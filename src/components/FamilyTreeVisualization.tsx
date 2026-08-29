import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { resolveAvatarUrl } from "@/lib/avatarUrl";
import { useLanguage } from "@/hooks/useLanguage";
import { Loader2, Users, ChevronDown, ChevronUp, User, Crown, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TreeNode {
  id: string;
  email: string;
  name: string | null;
  relationship: string | null;
  type: "predecessor" | "self" | "heir";
  avatarUrl?: string | null;
}

const FamilyTreeVisualization = () => {
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<TreeNode | null>(null);
  const [predecessors, setPredecessors] = useState<TreeNode[]>([]);
  const [heirs, setHeirs] = useState<TreeNode[]>([]);
  const [expanded, setExpanded] = useState(true);
  const { t } = useLanguage();

  useEffect(() => {
    fetchTreeData();
  }, []);

  const fetchTreeData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch current user profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      setCurrentUser({
        id: user.id,
        email: user.email || "",
        name: profile?.display_name || profile?.first_name || null,
        relationship: null,
        type: "self",
        avatarUrl: await resolveAvatarUrl(profile?.avatar_url),
      });

      // Fetch heirs (people I designated)
      // Only show family members (erede, famiglia) and non-hidden
      const { data: myHeirs } = await supabase
        .from("heirs")
        .select("*")
        .eq("owner_id", user.id)
        .in("relationship", ["erede", "famiglia"])
        .eq("is_hidden", false);

      if (myHeirs) {
        setHeirs(myHeirs.map(h => ({
          id: h.id,
          email: h.heir_email,
          name: h.heir_name,
          relationship: h.relationship,
          type: "heir" as const,
        })));
      }

      // Fetch predecessors (people who designated me as heir)
      // Only show if I'm a family member (erede, famiglia) and not hidden
      const { data: myPredecessors } = await supabase
        .from("heirs")
        .select("*")
        .eq("heir_email", user.email)
        .in("relationship", ["erede", "famiglia"])
        .eq("is_hidden", false);

      if (myPredecessors && myPredecessors.length > 0) {
        // Fetch profiles for each predecessor
        const ownerIds = myPredecessors.map(p => p.owner_id);
        const { data: ownerProfiles } = await supabase
          .from("profiles")
          .select("user_id, display_name, first_name, avatar_url")
          .in("user_id", ownerIds);

        const profileMap = new Map(ownerProfiles?.map(p => [p.user_id, p]) || []);

        const resolvedPredecessors = await Promise.all(
          myPredecessors.map(async (p) => {
            const profile = profileMap.get(p.owner_id);
            return {
              id: p.owner_id,
              email: "",
              name: profile?.display_name || profile?.first_name || "Gemello Digitale",
              relationship: p.relationship,
              type: "predecessor" as const,
              avatarUrl: await resolveAvatarUrl(profile?.avatar_url),
            };
          })
        );
        setPredecessors(resolvedPredecessors);
      }

    } catch (error) {
      console.error("Error fetching tree data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getRelationshipIcon = (relationship: string | null) => {
    switch (relationship) {
      case "famiglia":
      case "erede":
        return <Heart className="h-3 w-3" />;
      default:
        return <User className="h-3 w-3" />;
    }
  };

  const TreeNodeCard = ({ node, isCenter = false }: { node: TreeNode; isCenter?: boolean }) => (
    <div 
      className={`
        relative flex flex-col items-center p-3 rounded-xl border transition-all
        ${isCenter 
          ? "bg-gradient-to-br from-primary/20 to-primary/5 border-primary/50 shadow-lg shadow-primary/20" 
          : node.type === "predecessor"
            ? "bg-secondary/50 border-border hover:border-primary/30"
            : "bg-card border-border hover:border-primary/30"
        }
      `}
    >
      {/* Avatar */}
      <div className={`
        w-12 h-12 rounded-full flex items-center justify-center mb-2
        ${isCenter 
          ? "bg-primary text-primary-foreground" 
          : node.type === "predecessor"
            ? "bg-amber-500/20 text-amber-500"
            : "bg-primary/10 text-primary"
        }
      `}>
        {node.avatarUrl ? (
          <img 
            src={node.avatarUrl} 
            alt={node.name || "Avatar"} 
            className="w-full h-full rounded-full object-cover"
            onError={async (e) => {
              const refreshed = await resolveAvatarUrl(node.avatarUrl, { forceRefresh: true });
              if (refreshed) {
                (e.currentTarget as HTMLImageElement).src = refreshed;
              }
            }}
          />
        ) : isCenter ? (
          <Crown className="h-6 w-6" />
        ) : (
          <User className="h-6 w-6" />
        )}
      </div>

      {/* Name */}
      <div className="text-center">
        <div className={`font-medium text-sm ${isCenter ? "text-primary" : ""}`}>
          {node.name || node.email.split("@")[0]}
        </div>
        {!isCenter && node.email && (
          <div className="text-xs text-muted-foreground truncate max-w-[120px]">
            {node.email}
          </div>
        )}
        {node.relationship && (
          <div className="flex items-center justify-center gap-1 mt-1 text-xs text-primary">
            {getRelationshipIcon(node.relationship)}
            <span className="capitalize">{node.relationship}</span>
          </div>
        )}
      </div>

      {/* Type badge */}
      {!isCenter && (
        <div className={`
          absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-[10px] font-medium
          ${node.type === "predecessor" 
            ? "bg-amber-500 text-white" 
            : "bg-primary text-primary-foreground"
          }
        `}>
          {node.type === "predecessor" ? "Predecessore" : "Erede"}
        </div>
      )}
    </div>
  );

  const ConnectionLine = ({ direction }: { direction: "up" | "down" }) => (
    <div className="flex flex-col items-center py-2">
      <div className={`w-0.5 h-6 bg-gradient-to-${direction === "up" ? "t" : "b"} from-primary/50 to-transparent`} />
      {direction === "up" ? (
        <ChevronUp className="h-4 w-4 text-primary/50 -mt-1" />
      ) : (
        <ChevronDown className="h-4 w-4 text-primary/50 -mb-1" />
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const hasConnections = predecessors.length > 0 || heirs.length > 0;

  return (
    <div className="p-6 rounded-2xl bg-card border border-border">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="font-display text-xl font-semibold flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Albero Genealogico Digitale
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Visualizza le connessioni tra Gemelli Digitali
          </p>
        </div>
        {hasConnections && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? (
              <>
                <ChevronUp className="h-4 w-4 mr-1" />
                Riduci
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 mr-1" />
                Espandi
              </>
            )}
          </Button>
        )}
      </div>

      {expanded && (
        <div className="flex flex-col items-center">
          {/* Predecessors (Chi mi ha come erede) */}
          {predecessors.length > 0 && (
            <>
              <div className="text-xs text-muted-foreground mb-3 flex items-center gap-2">
                <div className="h-px w-8 bg-border" />
                Gemelli che ti hanno come erede
                <div className="h-px w-8 bg-border" />
              </div>
              <div className="flex flex-wrap justify-center gap-4 mb-2">
                {predecessors.map((node) => (
                  <TreeNodeCard key={node.id} node={node} />
                ))}
              </div>
              <ConnectionLine direction="down" />
            </>
          )}

          {/* Current User (Center) */}
          {currentUser && (
            <div className="my-4">
              <TreeNodeCard node={currentUser} isCenter />
              <div className="text-center mt-2 text-xs text-muted-foreground">
                Il tuo Gemello Digitale
              </div>
            </div>
          )}

          {/* Heirs (I miei eredi) */}
          {heirs.length > 0 && (
            <>
              <ConnectionLine direction="down" />
              <div className="text-xs text-muted-foreground mb-3 flex items-center gap-2">
                <div className="h-px w-8 bg-border" />
                I tuoi eredi designati
                <div className="h-px w-8 bg-border" />
              </div>
              <div className="flex flex-wrap justify-center gap-4">
                {heirs.map((node) => (
                  <TreeNodeCard key={node.id} node={node} />
                ))}
              </div>
            </>
          )}

          {/* Empty state */}
          {!hasConnections && (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nessuna connessione ancora</p>
              <p className="text-sm mt-1">
                Aggiungi eredi per iniziare a costruire il tuo albero genealogico digitale
              </p>
            </div>
          )}
        </div>
      )}

      {/* Legend */}
      {hasConnections && expanded && (
        <div className="mt-6 pt-4 border-t border-border flex flex-wrap justify-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-amber-500" />
            <span>Predecessori (hai accesso al loro Gemello)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary" />
            <span>Eredi (avranno accesso al tuo Gemello)</span>
          </div>
        </div>
      )}

      {/* Info about chain */}
      <div className="mt-4 p-3 rounded-lg bg-primary/5 border border-primary/10 text-sm text-center">
        <span className="text-primary">∞</span> Ogni erede può creare il proprio Gemello Digitale, 
        perpetuando la catena di memoria attraverso le generazioni.
      </div>
    </div>
  );
};

export default FamilyTreeVisualization;
