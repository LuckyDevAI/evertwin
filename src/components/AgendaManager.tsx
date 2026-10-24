import { useState, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { CalendarCheck2, Plus, Trash2, Check, Pencil, Tag, X, Sparkles, Send, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

// ---- Types ----
interface Category {
  id: string;
  name: string;
  color: string;
  created_at: string;
  todo_count?: number;
}

interface Todo {
  id: string;
  title: string;
  done: boolean;
  remind_at: string | null;
  created_at: string;
  categories: Category[];
}

const PRESET_COLORS = [
  '#3b82f6', '#ec4899', '#f59e0b',
  '#10b981', '#ef4444', '#14b8a6',
  '#f97316', '#ffffff', '#facc15',
];

// ---- Category Badge ----
function CategoryBadge({ cat }: { cat: Category }) {
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
      style={{
        background: cat.color + '22',
        color: cat.color,
        border: `1px solid ${cat.color}44`,
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: cat.color }} />
      {cat.name}
    </span>
  );
}

// ---- Tag Selector ----
function TagSelector({ categories, selected, onChange }: {
  categories: Category[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  if (categories.length === 0) return null;

  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]);
  };

  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {categories.map(cat => {
        const active = selected.includes(cat.id);
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => toggle(cat.id)}
            className={`transition-all rounded-full focus:outline-none ${
              active ? 'opacity-100 ring-2 ring-offset-1' : 'opacity-50 hover:opacity-80'
            }`}
            style={{ '--tw-ring-color': cat.color } as React.CSSProperties}
          >
            <CategoryBadge cat={cat} />
          </button>
        );
      })}
    </div>
  );
}

// ---- Main Component ----
const AgendaManager = () => {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [remindAt, setRemindAt] = useState('');
  const [selCats, setSelCats] = useState<string[]>([]);
  const [filter, setFilter] = useState<string | null>(null);

  // Category state
  const [showCatForm, setShowCatForm] = useState(false);
  const [catName, setCatName] = useState('');
  const [catColor, setCatColor] = useState(PRESET_COLORS[0]);
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatColor, setEditCatColor] = useState('');

  // Todo editing
  const [editingTodo, setEditingTodo] = useState<string | null>(null);
  const [editTodoTitle, setEditTodoTitle] = useState('');
  const [editRemindAt, setEditRemindAt] = useState('');
  const [editTodoCats, setEditTodoCats] = useState<string[]>([]);

  // AI state
  const [showAI, setShowAI] = useState(true);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [addedSuggestions, setAddedSuggestions] = useState<Set<number>>(new Set());
  const aiBoxRef = useRef<HTMLDivElement>(null);

  // Extract task-like lines from AI response
  const extractSuggestions = (text: string): { index: number; title: string }[] => {
    const results: { index: number; title: string }[] = [];
    text.split('\n').forEach((line, i) => {
      // Match lines like: - Task, * Task, 1. Task, 1) Task, • Task, ✅ Task, ⬜ Task
      const match = line.match(/^\s*(?:[-•*✅⬜➡️▶️🔹]|\d+[.)]\s*)\s*\*{0,2}(.+?)\*{0,2}\s*$/);
      if (match) {
        const title = match[1].replace(/\*{1,2}/g, '').replace(/^\s*[-:]\s*/, '').trim();
        if (title.length >= 3 && title.length <= 200) {
          results.push({ index: i, title });
        }
      }
    });
    return results;
  };

  const handleAddSuggestion = (suggestion: { index: number; title: string }) => {
    addTodoMutation.mutate({ title: suggestion.title, catIds: [] });
    setAddedSuggestions(prev => new Set(prev).add(suggestion.index));
    toast.success(`"${suggestion.title.slice(0, 40)}…" aggiunto!`);
  };

  // AI stream handler
  const handleAI = async (prompt?: string) => {
    const text = prompt || aiPrompt.trim();
    if (!text && !prompt) return;
    setAiLoading(true);
    setAiResponse('');
    setAiPrompt('');
    setAddedSuggestions(new Set());

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { toast.error('Devi essere autenticato'); setAiLoading(false); return; }

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agenda-ai`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ prompt: text }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: 'Errore AI' }));
        toast.error(err.error || 'Errore AI');
        setAiLoading(false);
        return;
      }

      if (!resp.body) throw new Error('Risposta non disponibile');
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let full = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              full += content;
              setAiResponse(full);
            }
          } catch { /* partial */ }
        }
      }

      if (aiBoxRef.current) aiBoxRef.current.scrollTop = aiBoxRef.current.scrollHeight;
    } catch (e: any) {
      toast.error(e.message || 'Errore AI');
    } finally {
      setAiLoading(false);
    }
  };

  // ---- Fetch categories ----
  const { data: categories = [] } = useQuery({
    queryKey: ['agenda-categories'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      const { data, error } = await supabase.from('categories').select('*').eq('user_id', user.id).order('name');
      if (error) throw error;

      // Count todos per category
      const { data: tags } = await supabase.from('todo_tags').select('category_id');
      const counts: Record<string, number> = {};
      (tags || []).forEach((t: any) => { counts[t.category_id] = (counts[t.category_id] || 0) + 1; });

      return (data || []).map((c: any) => ({ ...c, todo_count: counts[c.id] || 0 })) as Category[];
    },
  });

  // ---- Fetch todos ----
  const { data: todos = [], isLoading } = useQuery({
    queryKey: ['agenda-todos', filter],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      // Get todos
      let query = supabase.from('todos').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      const { data: todosData, error } = await query;
      if (error) throw error;

      // Get all tags
      const todoIds = (todosData || []).map((t: any) => t.id);
      if (todoIds.length === 0) return [];

      const { data: tagsData } = await supabase.from('todo_tags').select('todo_id, category_id').in('todo_id', todoIds);

      // Map categories to todos
      const catMap: Record<string, Category> = {};
      categories.forEach(c => { catMap[c.id] = c; });

      const todosWithCats = (todosData || []).map((todo: any) => {
        const todoCats = (tagsData || [])
          .filter((t: any) => t.todo_id === todo.id)
          .map((t: any) => catMap[t.category_id])
          .filter(Boolean);
        return { ...todo, categories: todoCats } as Todo;
      });

      // Filter by category
      if (filter) {
        return todosWithCats.filter(t => t.categories.some(c => c.id === filter));
      }
      return todosWithCats;
    },
    enabled: categories !== undefined,
  });

  // ---- Create todo ----
  const addTodoMutation = useMutation({
    mutationFn: async ({ title, catIds, remind_at }: { title: string; catIds: string[]; remind_at?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non autenticato');

      const { data, error } = await supabase.from('todos').insert({ user_id: user.id, title, remind_at: remind_at ? new Date(remind_at).toISOString() : null }).select().single();
      if (error) throw error;

      if (catIds.length > 0) {
        const tags = catIds.map(cid => ({ todo_id: data.id, category_id: cid }));
        await supabase.from('todo_tags').insert(tags);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agenda-todos'] });
      queryClient.invalidateQueries({ queryKey: ['agenda-categories'] });
      setTitle('');
      setRemindAt('');
      setSelCats([]);
    },
    onError: (e) => toast.error(e.message),
  });

  // ---- Toggle done ----
  const toggleDoneMutation = useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      const { error } = await supabase.from('todos').update({ done }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['agenda-todos'] }),
  });

  // ---- Delete todo ----
  const deleteTodoMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('todos').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agenda-todos'] });
      queryClient.invalidateQueries({ queryKey: ['agenda-categories'] });
      toast.success('Todo eliminato');
    },
  });

  // ---- Update todo ----
  const updateTodoMutation = useMutation({
    mutationFn: async ({ id, title, catIds, remind_at }: { id: string; title: string; catIds: string[]; remind_at: string }) => {
      const { error } = await supabase.from('todos').update({ title, remind_at: remind_at ? new Date(remind_at).toISOString() : null }).eq('id', id);
      if (error) throw error;

      // Replace tags
      await supabase.from('todo_tags').delete().eq('todo_id', id);
      if (catIds.length > 0) {
        const tags = catIds.map(cid => ({ todo_id: id, category_id: cid }));
        await supabase.from('todo_tags').insert(tags);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agenda-todos'] });
      queryClient.invalidateQueries({ queryKey: ['agenda-categories'] });
      setEditingTodo(null);
    },
    onError: (e) => toast.error(e.message),
  });

  // ---- Create category ----
  const createCatMutation = useMutation({
    mutationFn: async ({ name, color }: { name: string; color: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non autenticato');
      const { error } = await supabase.from('categories').insert({ user_id: user.id, name, color });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agenda-categories'] });
      setCatName('');
      setCatColor(PRESET_COLORS[0]);
      setShowCatForm(false);
      toast.success('Categoria creata');
    },
    onError: (e) => toast.error(e.message),
  });

  // ---- Update category ----
  const updateCatMutation = useMutation({
    mutationFn: async ({ id, name, color }: { id: string; name: string; color: string }) => {
      const { error } = await supabase.from('categories').update({ name, color }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agenda-categories'] });
      queryClient.invalidateQueries({ queryKey: ['agenda-todos'] });
      setEditingCat(null);
    },
  });

  // ---- Delete category ----
  const deleteCatMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agenda-categories'] });
      queryClient.invalidateQueries({ queryKey: ['agenda-todos'] });
      toast.success('Categoria eliminata');
    },
  });

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTodoMutation.mutate({ title: title.trim(), catIds: selCats, remind_at: remindAt });
  };

  const startEditTodo = (todo: Todo) => {
    setEditingTodo(todo.id);
    setEditTodoTitle(todo.title);
    const date = todo.remind_at ? new Date(todo.remind_at) : null;
    setEditRemindAt(date ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16) : '');
    setEditTodoCats(todo.categories.map(c => c.id));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarCheck2 className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Agenda AI</h3>
        </div>
        <Button variant={showAI ? 'default' : 'outline'} size="sm" onClick={() => setShowAI(!showAI)}>
          <Sparkles className="h-4 w-4 mr-1" />
          AI
        </Button>
      </div>

      {/* AI Panel */}
      {showAI && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-4 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-4 w-4 text-primary" />
              <h4 className="text-sm font-semibold text-primary">Gemello digitale</h4>
            </div>

            {/* Quick actions */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '💡 Suggeriscimi task', prompt: 'Suggeriscimi 3-5 nuovi task utili basandoti sulla mia agenda attuale.' },
                { label: '📊 Analizza agenda', prompt: 'Analizza la mia agenda e dammi consigli su priorità e organizzazione.' },
                { label: '🧹 Cosa posso eliminare?', prompt: 'Quali task completati o obsoleti potrei eliminare dalla mia agenda?' },
              ].map(q => (
                <Button
                  key={q.label}
                  variant="outline"
                  size="sm"
                  className="text-xs h-7"
                  disabled={aiLoading}
                  onClick={() => handleAI(q.prompt)}
                >
                  {q.label}
                </Button>
              ))}
            </div>

            {/* Custom prompt */}
            <div className="flex gap-2">
              <Textarea
                placeholder="Chiedi qualcosa all'AI sulla tua agenda…"
                value={aiPrompt}
                onChange={e => setAiPrompt(e.target.value)}
                rows={2}
                className="flex-1 text-sm resize-none"
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAI(); } }}
              />
              <Button
                size="icon"
                disabled={(!aiPrompt.trim() && !aiLoading) || aiLoading}
                onClick={() => handleAI()}
                className="self-end"
              >
                {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>

            {/* AI response */}
            {(aiResponse || aiLoading) && (
              <div
                ref={aiBoxRef}
                className="rounded-lg bg-background border border-border p-3 text-sm max-h-72 overflow-y-auto leading-relaxed"
              >
                {aiResponse ? (() => {
                  const suggestions = extractSuggestions(aiResponse);
                  const suggestionIndices = new Set(suggestions.map(s => s.index));
                  const lines = aiResponse.split('\n');

                  return (
                    <div className="space-y-1">
                      {lines.map((line, i) => {
                        const suggestion = suggestions.find(s => s.index === i);
                        if (suggestion) {
                          const isAdded = addedSuggestions.has(suggestion.index);
                          return (
                            <div key={i} className="flex items-start gap-2 group/sug py-0.5">
                              <button
                                onClick={() => !isAdded && handleAddSuggestion(suggestion)}
                                disabled={isAdded || addTodoMutation.isPending}
                                className={`mt-0.5 flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-all text-xs font-bold ${
                                  isAdded
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground'
                                }`}
                                title={isAdded ? 'Aggiunto!' : 'Aggiungi come task'}
                              >
                                {isAdded ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                              </button>
                              <span className={`flex-1 ${isAdded ? 'line-through text-muted-foreground' : ''}`}>
                                {line}
                              </span>
                            </div>
                          );
                        }
                        return <div key={i} className="whitespace-pre-wrap">{line || '\u00A0'}</div>;
                      })}
                      {suggestions.length > 0 && !aiLoading && (
                        <div className="pt-2 border-t border-border mt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full text-xs"
                            disabled={suggestions.every(s => addedSuggestions.has(s.index)) || addTodoMutation.isPending}
                            onClick={() => {
                              suggestions.forEach(s => {
                                if (!addedSuggestions.has(s.index)) handleAddSuggestion(s);
                              });
                            }}
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            Aggiungi tutti ({suggestions.filter(s => !addedSuggestions.has(s.index)).length})
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })() : (
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" /> Sto pensando…
                  </span>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Category filter */}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilter(null)}
            className={`text-xs px-3 py-1.5 rounded-full border transition ${
              filter === null ? 'bg-foreground text-background border-foreground' : 'border-border text-muted-foreground hover:border-foreground/30'
            }`}
          >
            Tutti
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id === filter ? null : cat.id)}
              className={`text-xs px-3 py-1.5 rounded-full border transition font-medium ${
                filter === cat.id ? 'text-white border-transparent' : 'border-border text-muted-foreground hover:border-foreground/30'
              }`}
              style={filter === cat.id ? { background: cat.color, borderColor: cat.color } : {}}
            >
              {cat.name}
              {typeof cat.todo_count === 'number' && (
                <span className="ml-1 opacity-70">({cat.todo_count})</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Add todo form with inline category management */}
      <Card>
        <CardContent className="pt-4">
          <form onSubmit={handleAddTodo} className="space-y-2">
            <div className="flex gap-2">
              <Input
                placeholder="Aggiungi un todo…"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" disabled={!title.trim() || addTodoMutation.isPending}>
                <Plus className="h-4 w-4 mr-1" />
                Aggiungi
              </Button>
            </div>

            {/* Tag selector + inline category management */}
            <div className="space-y-1"><Label htmlFor="agenda-remind-at">Data e ora avviso (opzionale)</Label><Input id="agenda-remind-at" type="datetime-local" value={remindAt} onChange={e=>setRemindAt(e.target.value)} /></div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                {categories.map(cat => {
                  const active = selCats.includes(cat.id);
                  const isEditing = editingCat === cat.id;
                  if (isEditing) {
                    return (
                      <div key={cat.id} className="flex items-center gap-1">
                        <input type="color" value={editCatColor} onChange={e => setEditCatColor(e.target.value)} className="w-6 h-6 rounded border border-border p-0.5 cursor-pointer" />
                        <Input value={editCatName} onChange={e => setEditCatName(e.target.value)} maxLength={40} className="h-7 w-24 text-xs" />
                        <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={() => updateCatMutation.mutate({ id: cat.id, name: editCatName, color: editCatColor })}>
                          <Check className="h-3 w-3" />
                        </Button>
                        <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={() => setEditingCat(null)}>
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    );
                  }
                  return (
                    <div key={cat.id} className="group/tag inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          const next = active ? selCats.filter(x => x !== cat.id) : [...selCats, cat.id];
                          setSelCats(next);
                        }}
                        className={`transition-all rounded-full focus:outline-none ${
                          active ? 'opacity-100 ring-2 ring-offset-1' : 'opacity-50 hover:opacity-80'
                        }`}
                        style={{ '--tw-ring-color': cat.color } as React.CSSProperties}
                      >
                        <CategoryBadge cat={cat} />
                      </button>
                      <div className="hidden group-hover/tag:inline-flex items-center gap-0.5 ml-0.5">
                        <button type="button" onClick={() => { setEditingCat(cat.id); setEditCatName(cat.name); setEditCatColor(cat.color); }} className="text-muted-foreground hover:text-primary">
                          <Pencil className="h-2.5 w-2.5" />
                        </button>
                        <button type="button" onClick={() => deleteCatMutation.mutate(cat.id)} className="text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Inline new category toggle */}
                {showCatForm ? (
                  <div className="flex items-center gap-1">
                    <input type="color" value={catColor} onChange={e => setCatColor(e.target.value)} className="w-6 h-6 rounded border border-border p-0.5 cursor-pointer" />
                    <Input
                      placeholder="Nome…"
                      value={catName}
                      onChange={e => setCatName(e.target.value)}
                      maxLength={40}
                      className="h-7 w-24 text-xs"
                    />
                    <Button type="button" size="icon" variant="ghost" className="h-6 w-6" disabled={!catName.trim()} onClick={() => createCatMutation.mutate({ name: catName.trim(), color: catColor })}>
                      <Check className="h-3 w-3" />
                    </Button>
                    <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={() => setShowCatForm(false)}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCatForm(true)}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition rounded-full border border-dashed border-border px-2 py-0.5"
                  >
                    <Tag className="h-3 w-3" />
                    <Plus className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Todo list */}
      {isLoading ? (
        <div className="text-center text-muted-foreground py-8">Caricamento…</div>
      ) : todos.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">
          <CalendarCheck2 className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>{filter ? 'Nessun todo per questa categoria.' : 'Nessun todo ancora.'}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {todos.map(todo =>
            editingTodo === todo.id ? (
              <Card key={todo.id} className="border-primary/20">
                <CardContent className="py-3 px-4">
                  <form onSubmit={e => { e.preventDefault(); updateTodoMutation.mutate({ id: todo.id, title: editTodoTitle, catIds: editTodoCats, remind_at: editRemindAt }); }} className="space-y-2">
                    <Input value={editTodoTitle} onChange={e => setEditTodoTitle(e.target.value)} autoFocus />
                    <Label htmlFor={`agenda-edit-${todo.id}`}>Data e ora avviso (opzionale)</Label><Input id={`agenda-edit-${todo.id}`} type="datetime-local" value={editRemindAt} onChange={e=>setEditRemindAt(e.target.value)} />
                    <TagSelector categories={categories} selected={editTodoCats} onChange={setEditTodoCats} />
                    <div className="flex gap-2">
                      <Button type="submit" size="sm">Salva</Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setEditingTodo(null)}>Annulla</Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            ) : (
              <Card key={todo.id} className={`group hover:border-primary/20 transition ${todo.done ? 'opacity-50' : ''}`}>
                <CardContent className="py-3 px-4">
                  <div className="flex items-start gap-3">
                    {/* Checkbox */}
                    <button
                      onClick={() => toggleDoneMutation.mutate({ id: todo.id, done: !todo.done })}
                      className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition ${
                        todo.done ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground/40 hover:border-primary'
                      }`}
                    >
                      {todo.done && <Check className="h-3 w-3" />}
                    </button>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-snug ${todo.done ? 'line-through text-muted-foreground' : ''}`}>
                        {todo.title}
                      </p>
                      {todo.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {todo.categories.map(cat => <CategoryBadge key={cat.id} cat={cat} />)}
                        </div>
                      )}
                      {todo.remind_at && <p className="mt-1 text-xs text-muted-foreground">{new Date(todo.remind_at).toLocaleString(undefined,{dateStyle:'short',timeStyle:'short'})}</p>}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-1 flex-shrink-0">
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Modifica attività" onClick={() => startEditTodo(todo)}>
                        <Pencil className="h-3 w-3 text-muted-foreground" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Elimina attività" onClick={() => deleteTodoMutation.mutate(todo.id)}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          )}
        </div>
      )}
    </div>
  );
};

export default AgendaManager;
