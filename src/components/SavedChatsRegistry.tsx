import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { MessageCircle, ChevronDown, ChevronUp, Clock, AlignJustify, Trash2, Eye } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface SavedChat {
  id: string;
  title: string;
  messages: { role: string; content: string }[];
  message_count: number;
  created_at: string;
}

const SavedChatsRegistry = () => {
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: chats, isLoading } = useQuery({
    queryKey: ["saved-chats"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("saved_chats")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data as unknown as SavedChat[]);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("saved_chats").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-chats"] });
      toast.success("Chat eliminata");
    },
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <div className="text-center text-muted-foreground py-4 text-sm">Caricamento...</div>
    );
  }

  if (!chats?.length) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              <MessageCircle className="h-4 w-4" />
              Chiacchierate salvate ({chats.length})
              <ChevronDown className="h-3 w-3" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48 bg-popover border border-border shadow-lg z-50">
            <DropdownMenuItem className="gap-2 cursor-pointer text-destructive focus:text-destructive"
              onClick={() => {
                chats.forEach(chat => deleteMutation.mutate(chat.id));
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Elimina tutte
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {chats.map((chat) => (
          <Card key={chat.id} className="border-border/50">
            <CardContent className="p-3">
              <div className="flex items-start justify-between gap-2">
                <button
                  className="flex-1 text-left"
                  onClick={() => setExpandedId(expandedId === chat.id ? null : chat.id)}
                >
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                    <span className="text-sm font-medium truncate">{chat.title}</span>
                    {expandedId === chat.id ? (
                      <ChevronUp className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    ) : (
                      <ChevronDown className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{formatDate(chat.created_at)}</span>
                    <span>•</span>
                    <span>{chat.message_count} messaggi</span>
                  </div>
                </button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="p-1.5 rounded-md hover:bg-secondary transition-colors flex-shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <AlignJustify className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-40 bg-popover border border-border shadow-lg z-50"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <DropdownMenuItem
                      className="gap-2 cursor-pointer"
                      onClick={() => setExpandedId(expandedId === chat.id ? null : chat.id)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {expandedId === chat.id ? "Chiudi" : "Leggi"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                      onClick={() => deleteMutation.mutate(chat.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Elimina
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Expanded: show messages */}
              {expandedId === chat.id && (
                <div className="mt-3 space-y-2 border-t border-border pt-3 max-h-[200px] overflow-y-auto">
                  {chat.messages.map((msg, i) => (
                    <div
                      key={i}
                      className={`text-xs p-2 rounded-lg ${
                        msg.role === "user"
                          ? "bg-primary/10 text-foreground ml-6"
                          : "bg-secondary text-foreground mr-6"
                      }`}
                    >
                      <span className="font-medium text-[10px] uppercase text-muted-foreground">
                        {msg.role === "user" ? "Tu" : "Gemello"}
                      </span>
                      <p className="mt-0.5 whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default SavedChatsRegistry;
