import { createContext, useEffect, useRef, useState } from "react";
import runChat from "../config/gemini";

export const Context = createContext();

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));


const closeOpenMarkdown = (text) => {
  let result = text;
  const fences = (result.match(/```/g) || []).length;
  if (fences % 2 === 1) {
    result += "\n```";
  } else {
    const bolds = (result.match(/\*\*/g) || []).length;
    if (bolds % 2 === 1) result += "**";
  }
  return result;
};


const loadChats = () => {
  try {
    const saved = localStorage.getItem("gemini-chats");
    const parsed = saved ? JSON.parse(saved) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c) => c && c.id && Array.isArray(c.messages) && c.messages.length > 0
    );
  } catch (error) {
    return [];
  }
};


const stripImages = (chats) =>
  chats.map((c) => ({
    ...c,
    messages: c.messages.map(({ image, ...rest }) => ({
      ...rest,
      hadImage: !!image || !!rest.hadImage,
    })),
  }));

const ContextProvider = (props) => {
  const [input, setInput] = useState("");
  
  const [image, setImage] = useState(null);

  const [chats, setChats] = useState(loadChats);
  const [currentId, setCurrentId] = useState(null); 
  const [messages, setMessages] = useState([]); 
  const [showResult, setShowResult] = useState(false);
  const [loading, setLoading] = useState(false);
  const runId = useRef(0);

  
  useEffect(() => {
    try {
      localStorage.setItem("gemini-chats", JSON.stringify(stripImages(chats)));
    } catch (error) {
      console.warn("Chats save nahi hui:", error);
    }
  }, [chats]);

  
  const newChat = () => {
    runId.current++; 
    setLoading(false);
    setShowResult(false);
    setMessages([]);
    setCurrentId(null);
    setInput("");
    setImage(null);
  };
  const openChat = (id) => {
    const chat = chats.find((c) => c.id === id);
    if (!chat) return;
    runId.current++;
    setLoading(false);
    setMessages(chat.messages);
    setCurrentId(id);
    setShowResult(true);
    setInput("");
    setImage(null);
  };

  
  const deleteChat = (id) => {
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (id === currentId) newChat();
  };

  
  const clearHistory = () => {
    setChats([]);
    newChat();
  };

  
  const runQuestion = async (question, baseMessages, imageObj) => {
    const myRun = ++runId.current;
    const myIndex = baseMessages.length;

   
    const history = baseMessages
      .filter((m) => m.answer && !m.failed)
      .slice(-10)
      .flatMap((m) => [
        { role: "user", text: m.question },
        { role: "model", text: m.answer },
      ]);

    
    let chatId = currentId;
    if (!chatId) {
      chatId = Date.now().toString();
      setCurrentId(chatId);
      setChats((prev) =>
        [{ id: chatId, title: question, messages: [] }, ...prev].slice(0, 30)
      );
    }

    setMessages([
      ...baseMessages,
      { question, answer: "", failed: false, image: imageObj },
    ]);
    setLoading(true);
    setShowResult(true);
    setInput("");

    let text = "";
    let failed = false;
    try {
      text = await runChat(question, history, imageObj);
      if (!text) {
        text = "Koi jawab nahi mila, dobara try karo.";
        failed = true;
      }
    } catch (error) {
      console.error(error);
      text = "Abhi server par load zyada hai. Thori der baad dobara try karo.";
      failed = true;
    }

   
    const savedMessages = [
      ...baseMessages,
      { question, answer: text, failed, image: imageObj },
    ];
    setChats((prev) => {
      const existing = prev.find((c) => c.id === chatId);
      if (!existing) return prev;
      return [
        { ...existing, messages: savedMessages },
        ...prev.filter((c) => c.id !== chatId),
      ];
    });

    if (runId.current !== myRun) return; // beech mein New Chat ya doosri chat khul gayi

    setLoading(false);

  
    const words = text.split(/(\s+)/);
    let typed = "";
    for (let i = 0; i < words.length; i++) {
      if (runId.current !== myRun) return;
      typed += words[i];
      const shown = closeOpenMarkdown(typed);
      setMessages((prev) =>
        prev.map((m, idx) =>
          idx === myIndex ? { ...m, answer: shown, failed } : m
        )
      );
      await delay(20);
    }
  };

 
  const onSent = async (prompt) => {
    if (loading) return;
    const fromCard = typeof prompt === "string";
    const imageObj = fromCard ? null : image;

    let question = (fromCard ? prompt : input).trim();
    if (!question && imageObj) question = "Describe this image";
    if (!question) return;

    if (imageObj) setImage(null);
    await runQuestion(question, messages, imageObj);
  };

 
  const regenerate = async () => {
    if (loading || messages.length === 0) return;
    const last = messages[messages.length - 1];
    await runQuestion(last.question, messages.slice(0, -1), last.image || null);
  };

  const contextValue = {
    input,
    setInput,
    image,
    setImage,
    chats,
    currentId,
    messages,
    showResult,
    loading,
    onSent,
    regenerate,
    newChat,
    openChat,
    deleteChat,
    clearHistory,
  };

  return (
    <Context.Provider value={contextValue}>
      {props.children}
    </Context.Provider>
  );
};

export default ContextProvider;