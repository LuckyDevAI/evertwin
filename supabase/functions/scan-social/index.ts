import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ScanRequest {
  social_link_id: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    if (!FIRECRAWL_API_KEY) {
      throw new Error("FIRECRAWL_API_KEY not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    // Verify user
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authError || !user) {
      throw new Error("Unauthorized");
    }

    const { social_link_id }: ScanRequest = await req.json();

    // Get the social link
    const { data: socialLink, error: linkError } = await supabase
      .from("social_links")
      .select("*")
      .eq("id", social_link_id)
      .eq("user_id", user.id)
      .single();

    if (linkError || !socialLink) {
      throw new Error("Social link not found");
    }

    console.log(`Scanning ${socialLink.platform}: ${socialLink.url}`);

    // Call Firecrawl API to scrape the social media page
    const firecrawlResponse = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: socialLink.url,
        formats: ["markdown", "links", "screenshot"],
        onlyMainContent: true,
        waitFor: 3000, // Wait for dynamic content
      }),
    });

    const firecrawlData = await firecrawlResponse.json();

    if (!firecrawlResponse.ok) {
      console.error("Firecrawl error:", firecrawlData);
      throw new Error(firecrawlData.error || "Failed to scrape social media");
    }

    const scrapedData = firecrawlData.data || firecrawlData;
    
    // Extract content from the scraped data
    const contentItems: any[] = [];
    
    // Try to extract dates from content
    const extractDate = (text: string): string | null => {
      // Common date patterns in social media
      const patterns = [
        /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/,  // DD/MM/YYYY or DD-MM-YYYY
        /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/,  // YYYY/MM/DD or YYYY-MM-DD
        /(\w+)\s+(\d{1,2}),?\s+(\d{4})/i,          // Month DD, YYYY
        /(\d{1,2})\s+(\w+)\s+(\d{4})/i,            // DD Month YYYY
      ];
      
      for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
          try {
            const dateStr = match[0];
            const parsed = new Date(dateStr);
            if (!isNaN(parsed.getTime())) {
              return parsed.toISOString();
            }
          } catch {
            // Continue to next pattern
          }
        }
      }
      return null;
    };
    
    // Parse markdown content to extract posts/content
    if (scrapedData.markdown) {
      // Split by common delimiters for social posts
      const sections = scrapedData.markdown.split(/\n---\n|\n\n\n/);
      
      // Assign incrementing dates for ordering (oldest first based on position)
      const baseDate = new Date();
      baseDate.setFullYear(baseDate.getFullYear() - 10); // Start from 10 years ago
      
      for (let i = 0; i < sections.length; i++) {
        const trimmed = sections[i].trim();
        if (trimmed.length > 50) { // Only meaningful content
          // Try to extract date from content, or use position-based date
          const extractedDate = extractDate(trimmed);
          const positionDate = new Date(baseDate.getTime() + (i * 24 * 60 * 60 * 1000)); // Add days
          
          contentItems.push({
            user_id: user.id,
            social_link_id: social_link_id,
            content_type: "post",
            content_text: trimmed.substring(0, 5000), // Limit text length
            content_url: socialLink.url,
            original_date: extractedDate || positionDate.toISOString(),
            scraped_at: new Date().toISOString(),
            is_visible: true,
          });
        }
      }
    }

    // Extract media URLs from links
    const mediaUrls: string[] = [];
    if (scrapedData.links) {
      for (const link of scrapedData.links) {
        if (/\.(jpg|jpeg|png|gif|webp|mp4|mov)(\?|$)/i.test(link)) {
          mediaUrls.push(link);
        }
      }
    }

    // Add screenshot if available
    if (scrapedData.screenshot) {
      contentItems.push({
        user_id: user.id,
        social_link_id: social_link_id,
        content_type: "screenshot",
        content_text: `Screenshot of ${socialLink.platform} profile`,
        media_urls: [scrapedData.screenshot],
        original_date: new Date().toISOString(),
        scraped_at: new Date().toISOString(),
        is_visible: true,
      });
    }

    // If we have media URLs, add them as photo content
    if (mediaUrls.length > 0) {
      contentItems.push({
        user_id: user.id,
        social_link_id: social_link_id,
        content_type: "photos",
        content_text: `${mediaUrls.length} photos from ${socialLink.platform}`,
        media_urls: mediaUrls.slice(0, 50), // Limit to 50 images
        original_date: new Date().toISOString(),
        scraped_at: new Date().toISOString(),
        is_visible: true,
      });
    }

    // Insert scraped content
    if (contentItems.length > 0) {
      const { error: insertError } = await supabase
        .from("social_content")
        .insert(contentItems);

      if (insertError) {
        console.error("Insert error:", insertError);
        throw new Error("Failed to save scraped content");
      }
    }

    // Update last scan timestamp
    await supabase
      .from("social_links")
      .update({ last_scan_at: new Date().toISOString() })
      .eq("id", social_link_id);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Scanned ${contentItems.length} content items from ${socialLink.platform}`,
        items_count: contentItems.length,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("Error scanning social:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
