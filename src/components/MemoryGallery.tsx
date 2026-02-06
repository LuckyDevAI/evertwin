import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Play, Calendar } from "lucide-react";
import ContentPrivacyMenu from "./ContentPrivacyMenu";

interface Memory {
  id: string;
  title: string;
  description: string | null;
  file_path: string;
  file_type: string;
  year: number | null;
  created_at: string;
}

interface MemoryGalleryProps {
  refreshTrigger?: number;
}

const MemoryGallery = ({ refreshTrigger }: MemoryGalleryProps) => {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);

  useEffect(() => {
    fetchMemories();
  }, [refreshTrigger]);

  const fetchMemories = async () => {
    try {
      const { data, error } = await supabase
        .from("memories")
        .select("*")
        .order("year", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setMemories(data || []);
    } catch (error) {
      console.error("Error fetching memories:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="aspect-square rounded-xl bg-secondary animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (memories.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>Nessun ricordo ancora caricato.</p>
        <p className="text-sm mt-2">Inizia a creare la tua eredità digitale!</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {memories.map((memory) => (
          <div
            key={memory.id}
            className="group relative aspect-square rounded-xl overflow-hidden cursor-pointer border border-border hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10"
            onClick={() => setSelectedMemory(memory)}
          >
            {memory.file_type === "image" ? (
              <img
                src={memory.file_path}
                alt={memory.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
            ) : (
              <div className="w-full h-full bg-secondary flex items-center justify-center relative">
                <video
                  src={memory.file_path}
                  className="w-full h-full object-cover"
                  muted
                />
                <div className="absolute inset-0 flex items-center justify-center bg-background/50">
                  <div className="p-3 rounded-full bg-primary/20 backdrop-blur-sm">
                    <Play className="h-8 w-8 text-primary" />
                  </div>
                </div>
              </div>
            )}

            {/* Privacy Menu - always visible */}
            <div className="absolute top-2 right-2 z-10">
              <ContentPrivacyMenu contentId={memory.id} />
            </div>

            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
              <h4 className="font-display font-semibold text-sm line-clamp-2">
                {memory.title}
              </h4>
              {memory.year && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                  <Calendar className="h-3 w-3" />
                  {memory.year}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {selectedMemory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-md p-4"
          onClick={() => setSelectedMemory(null)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setSelectedMemory(null)}
              className="absolute -top-12 right-0 p-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              Chiudi ✕
            </button>

            {/* Media */}
            <div className="flex-1 min-h-0 flex items-center justify-center">
              {selectedMemory.file_type === "image" ? (
                <img
                  src={selectedMemory.file_path}
                  alt={selectedMemory.title}
                  className="max-w-full max-h-[70vh] object-contain rounded-xl"
                />
              ) : (
                <video
                  src={selectedMemory.file_path}
                  controls
                  autoPlay
                  className="max-w-full max-h-[70vh] rounded-xl"
                />
              )}
            </div>

            {/* Info */}
            <div className="mt-4 text-center">
              <h3 className="font-display text-2xl font-bold">
                {selectedMemory.title}
              </h3>
              {selectedMemory.year && (
                <p className="text-primary mt-1">{selectedMemory.year}</p>
              )}
              {selectedMemory.description && (
                <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
                  {selectedMemory.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MemoryGallery;
