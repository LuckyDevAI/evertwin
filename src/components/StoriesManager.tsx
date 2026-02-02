import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { BookOpen, Plus, Trash2, Edit2, Save, X, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/useLanguage";

interface Story {
  id: string;
  title: string;
  content: string;
  story_date: string | null;
  created_at: string;
}

interface StoriesManagerProps {
  onSave?: () => void;
}

const StoriesManager = ({ onSave }: StoriesManagerProps) => {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [storyDate, setStoryDate] = useState("");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { t, currentLanguage } = useLanguage();

  useEffect(() => {
    fetchStories();
  }, []);

  const fetchStories = async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      const { data, error } = await supabase
        .from("stories" as any)
        .select("*")
        .eq("user_id", userData.user.id)
        .order("story_date", { ascending: false, nullsFirst: false });

      if (error) throw error;
      setStories((data as unknown as Story[]) || []);
    } catch (error) {
      console.error("Error fetching stories:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      toast({
        title: t('common.error'),
        description: t('stories.error.required'),
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error(t('common.notAuthenticated'));

      if (editingId) {
        const { error } = await supabase
          .from("stories" as any)
          .update({
            title: title.trim(),
            content: content.trim(),
            story_date: storyDate || null,
          })
          .eq("id", editingId);

        if (error) throw error;
        toast({ title: t('stories.updated') });
      } else {
        const { error } = await supabase.from("stories" as any).insert({
          user_id: userData.user.id,
          title: title.trim(),
          content: content.trim(),
          story_date: storyDate || null,
        });

        if (error) throw error;
        toast({ title: t('stories.saved') });
      }

      resetForm();
      fetchStories();
      onSave?.();
    } catch (error) {
      console.error("Error saving story:", error);
      toast({
        title: t('common.error'),
        description: t('stories.error.save'),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (story: Story) => {
    setEditingId(story.id);
    setTitle(story.title);
    setContent(story.content);
    setStoryDate(story.story_date || "");
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from("stories" as any).delete().eq("id", id);
      if (error) throw error;
      toast({ title: t('stories.deleted') });
      fetchStories();
    } catch (error) {
      console.error("Error deleting story:", error);
      toast({
        title: t('common.error'),
        description: t('stories.error.delete'),
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setTitle("");
    setContent("");
    setStoryDate("");
  };

  const getLocale = () => {
    const locales: Record<string, string> = {
      it: 'it-IT',
      en: 'en-US',
      es: 'es-ES',
      fr: 'fr-FR',
      de: 'de-DE',
    };
    return locales[currentLanguage] || 'it-IT';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-primary mb-3">
          <BookOpen className="h-6 w-6 text-primary-foreground" />
        </div>
        <h3 className="font-display text-lg font-semibold">{t('stories.title')}</h3>
        <p className="text-sm text-muted-foreground">
          {t('stories.description')}
        </p>
      </div>

      {!showForm ? (
        <Button onClick={() => setShowForm(true)} className="w-full">
          <Plus className="h-4 w-4 mr-2" />
          {t('stories.new')}
        </Button>
      ) : (
        <div className="space-y-4 p-4 border border-border rounded-xl bg-secondary/20">
          <div className="flex justify-between items-center">
            <h4 className="font-medium">
              {editingId ? t('stories.edit') : t('stories.new')}
            </h4>
            <Button variant="ghost" size="sm" onClick={resetForm}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-3">
            <div>
              <Label htmlFor="title">{t('stories.field.title')}</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('stories.field.title.placeholder')}
              />
            </div>

            <div>
              <Label htmlFor="storyDate">{t('stories.field.date')}</Label>
              <Input
                id="storyDate"
                type="date"
                value={storyDate}
                onChange={(e) => setStoryDate(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="content">{t('stories.field.content')}</Label>
              <Textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={t('stories.field.content.placeholder')}
                className="min-h-[150px]"
              />
            </div>

            <Button onClick={handleSave} disabled={saving} className="w-full">
              <Save className="h-4 w-4 mr-2" />
              {saving ? t('stories.saving') : t('stories.save')}
            </Button>
          </div>
        </div>
      )}

      {/* Stories List */}
      <div className="space-y-3 max-h-[300px] overflow-y-auto">
        {stories.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>{t('stories.empty')}</p>
            <p className="text-sm">{t('stories.empty.hint')}</p>
          </div>
        ) : (
          stories.map((story) => (
            <div
              key={story.id}
              className="p-4 border border-border rounded-xl bg-card hover:border-primary/50 transition-colors"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h4 className="font-medium">{story.title}</h4>
                  {story.story_date && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(story.story_date).toLocaleDateString(getLocale(), {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </div>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(story)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(story.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-3">
                {story.content}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default StoriesManager;
