import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Check, Trash2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

interface GroceryItem {
  id: string;
  name: string;
  is_bought: boolean;
  created_at: string;
}

interface GroceryManagerProps {
  itemToAdd?: string | null;
  itemToRemove?: string | null;
  onVoiceHandled?: () => void;
}

const GroceryManager = ({ itemToAdd, itemToRemove, onVoiceHandled }: GroceryManagerProps) => {
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [newItem, setNewItem] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("grocery_items")
      .select("*")
      .eq("user_id", user.id)
      .order("is_bought", { ascending: true })
      .order("created_at", { ascending: false });
    if (data) setItems(data as GroceryItem[]);
    setLoading(false);
  };

  useEffect(() => { fetchItems(); }, []);

  // Voice: add item
  useEffect(() => {
    if (!itemToAdd) return;
    addItem(itemToAdd);
    onVoiceHandled?.();
  }, [itemToAdd]);

  // Voice: remove/mark bought
  useEffect(() => {
    if (!itemToRemove) return;
    const target = items.find(i => 
      !i.is_bought && i.name.toLowerCase().includes(itemToRemove.toLowerCase())
    );
    if (target) {
      toggleBought(target.id, true);
      toast.success(`"${target.name}" comprato!`);
    } else {
      toast.error(`"${itemToRemove}" non trovato nella lista`);
    }
    onVoiceHandled?.();
  }, [itemToRemove]);

  const addItem = async (name?: string) => {
    const itemName = (name || newItem).trim();
    if (!itemName) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("grocery_items").insert({
      user_id: user.id,
      name: itemName,
    });
    if (!error) {
      setNewItem("");
      fetchItems();
      toast.success(`"${itemName}" aggiunto alla spesa`);
    }
  };

  const toggleBought = async (id: string, bought: boolean) => {
    await supabase.from("grocery_items").update({ is_bought: bought }).eq("id", id);
    fetchItems();
  };

  const deleteItem = async (id: string) => {
    await supabase.from("grocery_items").delete().eq("id", id);
    fetchItems();
  };

  const pending = items.filter(i => !i.is_bought);
  const bought = items.filter(i => i.is_bought);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <ShoppingCart className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-display font-bold">Lista della Spesa</h3>
      </div>

      {/* Add item */}
      <div className="flex gap-2">
        <Input
          placeholder="Aggiungi un prodotto..."
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addItem()}
        />
        <Button onClick={() => addItem()} size="icon">
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-4 text-muted-foreground text-sm">Caricamento...</div>
      ) : items.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <ShoppingCart className="h-10 w-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">La lista è vuota</p>
          <p className="text-xs mt-1">Aggiungi prodotti o dì "Aggiungi alla spesa latte"</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Pending */}
          {pending.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Da comprare ({pending.length})</p>
              {pending.map(item => (
                <div key={item.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
                  <button
                    onClick={() => toggleBought(item.id, true)}
                    className="w-5 h-5 rounded-full border-2 border-primary/40 hover:border-primary hover:bg-primary/10 transition-colors flex-shrink-0"
                  />
                  <span className="flex-1 text-sm">{item.name}</span>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteItem(item.id)}>
                    <Trash2 className="h-3 w-3 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Bought */}
          {bought.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Comprati ({bought.length})</p>
              {bought.map(item => (
                <div key={item.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                  <button
                    onClick={() => toggleBought(item.id, false)}
                    className="w-5 h-5 rounded-full border-2 border-primary bg-primary flex items-center justify-center flex-shrink-0"
                  >
                    <Check className="h-3 w-3 text-primary-foreground" />
                  </button>
                  <span className="flex-1 text-sm line-through text-muted-foreground">{item.name}</span>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteItem(item.id)}>
                    <Trash2 className="h-3 w-3 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GroceryManager;
