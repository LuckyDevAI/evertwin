import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, MessageCircle, Send, Trash2, CheckCircle, XCircle, Clock, ChevronDown, ChevronUp, PenLine } from "lucide-react";
import { useUserRole } from "@/hooks/useUserRole";
import { useLanguage } from "@/hooks/useLanguage";

interface BlogPost {
  id: string;
  user_id: string;
  title: string;
  content: string;
  is_approved: boolean;
  is_hidden: boolean;
  likes_count: number;
  comments_count: number;
  created_at: string;
  author_name?: string;
}

interface BlogComment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  is_approved: boolean;
  created_at: string;
  author_name?: string;
}

const BlogManager = () => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [expandedPost, setExpandedPost] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, BlogComment[]>>({});
  const [commentText, setCommentText] = useState<Record<string, string>>({});
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [userId, setUserId] = useState<string | null>(null);
  const { isAdmin } = useUserRole();
  const { t } = useLanguage();

  // Fetch current user
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id ?? null);
    });
  }, []);

  // Fetch posts
  const fetchPosts = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Blog fetch error:", error);
      setLoading(false);
      return;
    }

    // Fetch author names
    const userIds = [...new Set((data || []).map(p => p.user_id))];
    let authorMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, first_name")
        .in("user_id", userIds);
      (profiles || []).forEach(p => {
        authorMap[p.user_id] = p.display_name || p.first_name || "Utente";
      });
    }

    setPosts((data || []).map(p => ({ ...p, author_name: authorMap[p.user_id] || "Utente" })));
    setLoading(false);
  }, []);

  // Fetch user likes
  const fetchLikes = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("blog_likes")
      .select("post_id")
      .eq("user_id", userId);
    setLikedPosts(new Set((data || []).map(l => l.post_id)));
  }, [userId]);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);
  useEffect(() => { fetchLikes(); }, [fetchLikes]);

  // Realtime updates
  useEffect(() => {
    const channel = supabase
      .channel("blog-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "blog_posts" }, () => fetchPosts())
      .on("postgres_changes", { event: "*", schema: "public", table: "blog_comments" }, () => {
        if (expandedPost) fetchComments(expandedPost);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchPosts, expandedPost]);

  const fetchComments = async (postId: string) => {
    const { data, error } = await supabase
      .from("blog_comments")
      .select("*")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });

    if (error) return;

    const userIds = [...new Set((data || []).map(c => c.user_id))];
    let authorMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, first_name")
        .in("user_id", userIds);
      (profiles || []).forEach(p => {
        authorMap[p.user_id] = p.display_name || p.first_name || "Utente";
      });
    }

    setComments(prev => ({
      ...prev,
      [postId]: (data || []).map(c => ({ ...c, author_name: authorMap[c.user_id] || "Utente" })),
    }));
  };

  const handleSubmitPost = async () => {
    if (!userId || !newTitle.trim() || !newContent.trim()) return;
    setSubmitting(true);
    const { error } = await supabase.from("blog_posts").insert({
      user_id: userId,
      title: newTitle.trim().slice(0, 200),
      content: newContent.trim().slice(0, 5000),
    });
    setSubmitting(false);
    if (error) {
      toast.error("Errore nella pubblicazione");
      return;
    }
    toast.success("Post inviato! Sarà visibile dopo la moderazione.");
    setNewTitle("");
    setNewContent("");
    setShowForm(false);
    fetchPosts();
  };

  const handleLike = async (postId: string) => {
    if (!userId) return;
    if (likedPosts.has(postId)) {
      await supabase.from("blog_likes").delete().eq("post_id", postId).eq("user_id", userId);
      setLikedPosts(prev => { const s = new Set(prev); s.delete(postId); return s; });
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes_count: Math.max(0, p.likes_count - 1) } : p));
    } else {
      await supabase.from("blog_likes").insert({ post_id: postId, user_id: userId });
      setLikedPosts(prev => new Set(prev).add(postId));
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes_count: p.likes_count + 1 } : p));
    }
  };

  const handleComment = async (postId: string) => {
    const text = commentText[postId]?.trim();
    if (!userId || !text) return;
    const { error } = await supabase.from("blog_comments").insert({
      post_id: postId,
      user_id: userId,
      content: text.slice(0, 2000),
    });
    if (error) {
      toast.error("Errore nell'invio del commento");
      return;
    }
    toast.success("Commento inviato! Sarà visibile dopo la moderazione.");
    setCommentText(prev => ({ ...prev, [postId]: "" }));
    fetchComments(postId);
  };

  const toggleComments = (postId: string) => {
    if (expandedPost === postId) {
      setExpandedPost(null);
    } else {
      setExpandedPost(postId);
      fetchComments(postId);
    }
  };

  // Admin actions
  const handleApprovePost = async (postId: string) => {
    await supabase.from("blog_posts").update({ is_approved: true }).eq("id", postId);
    toast.success("Post approvato!");
    fetchPosts();
  };

  const handleHidePost = async (postId: string) => {
    await supabase.from("blog_posts").update({ is_hidden: true }).eq("id", postId);
    toast.success("Post nascosto");
    fetchPosts();
  };

  const handleDeletePost = async (postId: string) => {
    await supabase.from("blog_posts").delete().eq("id", postId);
    toast.success("Post eliminato");
    fetchPosts();
  };

  const handleApproveComment = async (commentId: string, postId: string) => {
    await supabase.from("blog_comments").update({ is_approved: true }).eq("id", commentId);
    toast.success("Commento approvato!");
    fetchComments(postId);
  };

  const handleDeleteComment = async (commentId: string, postId: string) => {
    await supabase.from("blog_comments").delete().eq("id", commentId);
    toast.success("Commento eliminato");
    fetchComments(postId);
  };

  const formatDate = (date: string) => new Date(date).toLocaleDateString("it-IT", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-foreground">📝 Blog Community</h2>
        <Button size="sm" onClick={() => setShowForm(!showForm)} variant={showForm ? "secondary" : "default"}>
          <PenLine className="h-4 w-4 mr-1" />
          {showForm ? "Chiudi" : "Scrivi"}
        </Button>
      </div>

      {/* New post form */}
      {showForm && (
        <Card className="border-primary/30">
          <CardContent className="pt-4 space-y-3">
            <Input
              placeholder="Titolo del post..."
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              maxLength={200}
            />
            <Textarea
              placeholder="Scrivi il tuo post..."
              value={newContent}
              onChange={e => setNewContent(e.target.value)}
              rows={4}
              maxLength={5000}
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Il post sarà visibile dopo approvazione di un moderatore.
              </span>
              <Button
                size="sm"
                onClick={handleSubmitPost}
                disabled={submitting || !newTitle.trim() || !newContent.trim()}
              >
                <Send className="h-4 w-4 mr-1" />
                Pubblica
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Posts */}
      {posts.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">Nessun post ancora. Sii il primo a scrivere!</p>
      ) : (
        posts.map(post => (
          <Card key={post.id} className={`${post.is_hidden ? "opacity-50" : ""} ${!post.is_approved ? "border-yellow-500/40" : ""}`}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-base leading-tight">{post.title}</CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    {post.author_name} · {formatDate(post.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {!post.is_approved && (
                    <Badge variant="outline" className="text-yellow-500 border-yellow-500/40 text-[10px]">
                      <Clock className="h-3 w-3 mr-0.5" /> In attesa
                    </Badge>
                  )}
                  {post.user_id === userId && !post.is_approved && (
                    <Badge variant="secondary" className="text-[10px]">Tuo</Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-foreground whitespace-pre-wrap">{post.content}</p>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className={`gap-1 ${likedPosts.has(post.id) ? "text-red-500" : "text-muted-foreground"}`}
                  onClick={() => handleLike(post.id)}
                >
                  <Heart className={`h-4 w-4 ${likedPosts.has(post.id) ? "fill-current" : ""}`} />
                  {post.likes_count > 0 && post.likes_count}
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1 text-muted-foreground"
                  onClick={() => toggleComments(post.id)}
                >
                  <MessageCircle className="h-4 w-4" />
                  {post.comments_count > 0 && post.comments_count}
                  {expandedPost === post.id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </Button>

                {/* Admin moderation */}
                {isAdmin && (
                  <div className="ml-auto flex items-center gap-1">
                    {!post.is_approved && (
                      <Button variant="ghost" size="sm" className="text-green-500 h-7 w-7 p-0" onClick={() => handleApprovePost(post.id)}>
                        <CheckCircle className="h-4 w-4" />
                      </Button>
                    )}
                    {!post.is_hidden && (
                      <Button variant="ghost" size="sm" className="text-yellow-500 h-7 w-7 p-0" onClick={() => handleHidePost(post.id)}>
                        <XCircle className="h-4 w-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" className="text-destructive h-7 w-7 p-0" onClick={() => handleDeletePost(post.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>

              {/* Comments section */}
              {expandedPost === post.id && (
                <div className="border-t border-border pt-3 space-y-3">
                  {(comments[post.id] || []).map(comment => (
                    <div key={comment.id} className="flex gap-2 text-sm">
                      <div className="flex-1 min-w-0">
                        <span className="font-medium text-foreground">{comment.author_name}</span>
                        <span className="text-muted-foreground ml-2 text-xs">{formatDate(comment.created_at)}</span>
                        {!comment.is_approved && (
                          <Badge variant="outline" className="text-yellow-500 border-yellow-500/40 text-[9px] ml-1">
                            In attesa
                          </Badge>
                        )}
                        <p className="text-foreground/80 mt-0.5">{comment.content}</p>
                      </div>
                      {isAdmin && (
                        <div className="flex items-start gap-0.5 flex-shrink-0">
                          {!comment.is_approved && (
                            <Button variant="ghost" size="sm" className="text-green-500 h-6 w-6 p-0" onClick={() => handleApproveComment(comment.id, post.id)}>
                              <CheckCircle className="h-3 w-3" />
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" className="text-destructive h-6 w-6 p-0" onClick={() => handleDeleteComment(comment.id, post.id)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Add comment */}
                  <div className="flex gap-2">
                    <Input
                      placeholder="Scrivi un commento..."
                      value={commentText[post.id] || ""}
                      onChange={e => setCommentText(prev => ({ ...prev, [post.id]: e.target.value }))}
                      maxLength={2000}
                      className="text-sm"
                      onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleComment(post.id); } }}
                    />
                    <Button size="sm" variant="secondary" onClick={() => handleComment(post.id)} disabled={!commentText[post.id]?.trim()}>
                      <Send className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};

export default BlogManager;
