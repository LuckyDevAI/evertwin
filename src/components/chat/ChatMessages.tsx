import { useRef, useEffect } from "react";
import { Bot, User, Loader2, Image as ImageIcon } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
  images?: string[];
}

interface ChatMessagesProps {
  messages: Message[];
  isLoading: boolean;
}

const ChatMessages = ({ messages, isLoading }: ChatMessagesProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="h-[300px] overflow-y-auto border border-border rounded-xl p-4 space-y-4 bg-secondary/20">
      {messages.length === 0 && !isLoading ? (
        <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
          <Bot className="h-12 w-12 mb-3 opacity-50" />
          <p className="text-sm text-center">
            Parla o scrivi per iniziare la conversazione.
          </p>
        </div>
      ) : (
        messages.map((message, index) => (
          <div
            key={index}
            className={`flex gap-3 ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {message.role === "assistant" && (
              <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center flex-shrink-0">
                <Bot className="h-4 w-4 text-primary-foreground" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-xl px-4 py-2 ${
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-foreground"
              }`}
            >
              <p className="text-sm whitespace-pre-wrap">
                {message.content.split(/(https?:\/\/[^\s]+)/g).map((part, i) => {
                  if (!/^https?:\/\//.test(part)) return part;
                  const isNav = /waze\.com|maps\.google|maps\.apple|google\.\w+\/maps/i.test(part);
                  return (
                    <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline text-blue-400 hover:text-blue-300 break-all font-semibold">
                      {isNav ? "📍 PORTAMI LÀ" : part}
                    </a>
                  );
                })}
              </p>
              {message.images && message.images.length > 0 && (
                <div className="mt-2 space-y-2">
                  {message.images.map((img, imgIdx) => (
                    <img
                      key={imgIdx}
                      src={img}
                      alt={`Immagine generata ${imgIdx + 1}`}
                      className="rounded-lg max-w-full max-h-[250px] object-contain border border-border"
                    />
                  ))}
                </div>
              )}
            </div>
            {message.role === "user" && (
              <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))
      )}
      {isLoading && (
        <div className="flex gap-3 justify-start">
          <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center flex-shrink-0">
            <Bot className="h-4 w-4 text-primary-foreground" />
          </div>
          <div className="bg-secondary rounded-xl px-4 py-2">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default ChatMessages;
