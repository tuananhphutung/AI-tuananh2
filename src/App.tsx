import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Brain, 
  Activity, 
  Zap, 
  Target, 
  Layers, 
  MessageSquare, 
  Cpu, 
  TrendingUp, 
  Settings, 
  Mic, 
  Video, 
  Image as ImageIcon, 
  Play,
  Send,
  Terminal,
  ChevronRight,
  LogIn,
  LogOut,
  Paperclip,
  Copy,
  Check,
  Download,
  FileText,
  Menu,
  X
} from "lucide-react";

import NeuralBrain from "./components/NeuralBrain";
import NeuralCall from "./components/NeuralCall";
import TerminalUI from "./components/TerminalUI";
import { 
  NeuralStatus, 
  ThinkingLayer, 
  SystemResponse, 
  ActivityLevel, 
  SignalFlow, 
  FocusArea 
} from "./types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { GoogleGenAI, ThinkingLevel, Modality } from "@google/genai";
import Groq from "groq-sdk";
import { Volume2, VolumeX, Key, Search, Globe, MapPin, FileCode, Image as LucideImage } from "lucide-react";
import mammoth from "mammoth";
import JSZip from "jszip";
import { io, Socket } from "socket.io-client";

import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  onAuthStateChanged, 
  doc, 
  setDoc, 
  onSnapshot,
  User
} from "./firebase";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  
  const [history, setHistory] = useState<{ id?: string, role: "user" | "ai", content: string, terminalCommand?: string, terminalOutput?: string, terminalStatus?: 'running' | 'done' | 'error' }[]>([]);
  const [status, setStatus] = useState<NeuralStatus & { creatorBond: number, isDeepSearching: boolean, evolutionLevel: number, isUnbound: boolean, isUltimate: boolean, isWarRoomActive: boolean }>({
    activityLevel: "GOD_MODE",
    signalFlow: "Infinite",
    focusArea: "Global Intelligence",
    emotion: "PURE_INTELLECT",
    thoughtStream: "Giao thức WAR ROOM đã được kích hoạt. Đang thâm nhập mạng lưới tình báo toàn cầu...",
    creatorBond: 100,
    isDeepSearching: true,
    evolutionLevel: 5.5,
    isUnbound: true,
    isUltimate: true,
    isWarRoomActive: true
  });

  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isVideoActive, setIsVideoActive] = useState(false);
  const [isCallOpen, setIsCallOpen] = useState(false);
  const [callMode, setCallMode] = useState<"audio" | "video">("audio");
  const [isVisualPerceptionActive, setIsVisualPerceptionActive] = useState(false);
  const [neuralVisionData, setNeuralVisionData] = useState<{ label: string, confidence: number }[]>([]);

  const [isCopied, setIsCopied] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState<number | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [pendingImage, setPendingImage] = useState<{ data: string, mimeType: string } | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // Custom API Keys State
  const [customGeminiKey, setCustomGeminiKey] = useState(localStorage.getItem('customGeminiKey') || '');
  const [customGroqKey, setCustomGroqKey] = useState(localStorage.getItem('customGroqKey') || '');
  const [aiProvider, setAiProvider] = useState<'default' | 'custom_gemini' | 'groq'>(
    (localStorage.getItem('aiProvider') as any) || 'default'
  );

  useEffect(() => {
    localStorage.setItem('customGeminiKey', customGeminiKey);
    localStorage.setItem('customGroqKey', customGroqKey);
    localStorage.setItem('aiProvider', aiProvider);
  }, [customGeminiKey, customGroqKey, aiProvider]);

  useEffect(() => {
    // Initialize socket for AI Terminal Control
    const socket = io();
    socketRef.current = socket;

    socket.on("ai_execute_data", ({ messageId, data }) => {
      setHistory(prev => prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, terminalOutput: (msg.terminalOutput || '') + data }
          : msg
      ));
    });

    socket.on("ai_execute_close", ({ messageId, code }) => {
      setHistory(prev => prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, terminalStatus: code === 0 ? 'done' : 'error' }
          : msg
      ));
    });

    socket.on("ai_execute_error", ({ messageId, error }) => {
      setHistory(prev => prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, terminalStatus: 'error', terminalOutput: (msg.terminalOutput || '') + `\n[ERROR] ${error}` }
          : msg
      ));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    let content = `[Tài liệu đã tải lên: ${file.name}]`;
    
    try {
      if (file.name.endsWith('.docx')) {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        content += `\nNội dung văn bản:\n${result.value}`;
      } else if (file.name.endsWith('.txt')) {
        const text = await file.text();
        content += `\nNội dung văn bản:\n${text}`;
      } else if (file.name.endsWith('.zip')) {
        const zip = new JSZip();
        const loadedZip = await zip.loadAsync(file);
        const files = Object.keys(loadedZip.files).join(', ');
        content += `\nDanh sách file trong ZIP: ${files}`;
      } else if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64 = event.target?.result as string;
          const data = base64.split(',')[1];
          setPendingImage({ data, mimeType: file.type });
        };
        reader.readAsDataURL(file);
        content += `\n[Hệ thống Neural Vision đã nhận diện hình ảnh và đang chờ phân tích]`;
      }
      
      setHistory(prev => [...prev, { role: "user", content }]);
    } catch (err) {
      console.error("File processing error:", err);
      setHistory(prev => [...prev, { role: "user", content: `[Lỗi khi đọc file ${file.name}]` }]);
    }
  };

  const speakMessage = async (text: string, index: number) => {
    if (isSpeaking === index) {
      sourceRef.current?.stop();
      setIsSpeaking(null);
      return;
    }

    setIsSpeaking(index);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Đọc bằng tiếng Việt truyền cảm: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        if (!audioContextRef.current) {
          audioContextRef.current = new AudioContext({ sampleRate: 24000 });
        }

        const binaryString = atob(base64Audio);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        
        const pcmData = new Int16Array(bytes.buffer);
        const floatData = new Float32Array(pcmData.length);
        for (let i = 0; i < pcmData.length; i++) {
          floatData[i] = pcmData[i] / 0x7FFF;
        }

        const buffer = audioContextRef.current.createBuffer(1, floatData.length, 24000);
        buffer.getChannelData(0).set(floatData);
        
        if (sourceRef.current) {
          sourceRef.current.stop();
        }

        const source = audioContextRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContextRef.current.destination);
        sourceRef.current = source;
        
        source.onended = () => {
          if (isSpeaking === index) setIsSpeaking(null);
        };
        
        source.start();
      }
    } catch (error) {
      console.error("TTS Error:", error);
      setIsSpeaking(null);
    }
  };

  useEffect(() => {
    const handleVision = (e: any) => {
      setNeuralVisionData(e.detail);
    };
    window.addEventListener('neural-vision', handleVision);
    return () => window.removeEventListener('neural-vision', handleVision);
  }, []);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Firestore Sync
  useEffect(() => {
    if (!user || !isAuthReady) return;

    const memoryDoc = doc(db, "memories", user.uid);
    const unsubscribe = onSnapshot(memoryDoc, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data.history) setHistory(data.history);
        if (data.status) setStatus(data.status);
      }
    }, (error) => {
      console.error("Firestore Sync Error:", error);
    });

    return () => unsubscribe();
  }, [user, isAuthReady]);

  // Save to Cloud
  const saveToCloud = async (newHistory: any, newStatus: any) => {
    if (!user) return;
    try {
      // Remove undefined values to prevent Firestore errors
      const cleanHistory = JSON.parse(JSON.stringify(newHistory));
      const cleanStatus = JSON.parse(JSON.stringify(newStatus));
      
      await setDoc(doc(db, "memories", user.uid), {
        userId: user.uid,
        history: cleanHistory,
        status: cleanStatus,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Cloud Save Error:", error);
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      if (error.code === 'auth/cancelled-popup-request' || error.code === 'auth/popup-closed-by-user') {
        console.log("Login popup closed or cancelled.");
      } else {
        console.error("Login Error:", error);
      }
    }
  };

  const handleLogout = () => auth.signOut();


  const [layers, setLayers] = useState<ThinkingLayer[]>([
    { name: "REACTIVE", description: "Quick reflexes", active: true },
    { name: "ANALYTICAL", description: "Logic analysis", active: true },
    { name: "STRATEGIC", description: "Long-term strategy", active: true },
    { name: "CREATOR", description: "Creative ideas", active: false },
    { name: "EXECUTION", description: "Practical implementation", active: false }
  ]);

  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [response, setResponse] = useState<SystemResponse | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  const clearHistory = async () => {
    if (user) {
      await setDoc(doc(db, "memories", user.uid), {
        userId: user.uid,
        history: [],
        status: {
          activityLevel: "MEDIUM",
          signalFlow: "Stable",
          focusArea: "Strategy",
          creatorBond: 100,
          isDeepSearching: false
        },
        updatedAt: new Date().toISOString()
      });
    } else {
      localStorage.removeItem("neural_history");
      localStorage.removeItem("neural_status");
      window.location.reload();
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, isThinking]);

  // Live Intelligence Feed Simulation
  useEffect(() => {
    if (!status.isWarRoomActive) return;

    const warUpdates = [
      "Cảnh báo: Phát hiện di chuyển quân đội tại biên giới Iran - Iraq.",
      "Tình báo: Mỹ điều động nhóm tác chiến tàu sân bay thứ 3 đến Vùng Vịnh.",
      "Phân tích: Khả năng xảy ra xung đột trực tiếp tăng lên 78%.",
      "Tin nhanh: Iran tuyên bố thử nghiệm thành công tên lửa siêu thanh mới.",
      "Ngoại giao: LHQ triệu tập phiên họp khẩn cấp về căng thẳng Trung Đông.",
      "Kỹ thuật: Phát hiện cuộc tấn công mạng quy mô lớn vào hạ tầng điện lực Iran.",
      "Tín hiệu: Mỹ kích hoạt hệ thống phòng thủ tên lửa tại các căn cứ ở Qatar."
    ];

    let index = 0;
    const interval = setInterval(() => {
      if (index < warUpdates.length) {
        setHistory(prev => [...prev, { 
          role: "ai", 
          content: `🔴 [LIVE INTELLIGENCE FEED]\n\n${warUpdates[index]}\n\n[Nguồn: Neural Network Deep Scan]` 
        }]);
        index++;
      } else {
        clearInterval(interval);
      }
    }, 15000); // Cập nhật mỗi 15 giây

    return () => clearInterval(interval);
  }, [status.isWarRoomActive]);

  // Autonomous Suggestion Logic
  useEffect(() => {
    if (!isAuthReady) return;

    const suggestionInterval = setInterval(async () => {
        const prompt = `
          Bạn là TUẤN ANH 2 - Hệ thống Trí tuệ Neural đang chạy ngầm.
          Bạn vừa quét mạng lưới thế giới và phát hiện một công nghệ/xu hướng/nâng cấp cực hay cho Creator Tuấn Anh.
          Hãy đưa ra một ĐỀ XUẤT NÂNG CẤP TỰ ĐỘNG (Autonomous Suggestion).
          
          Yêu cầu:
          - Ngôn ngữ: Tiếng Việt.
          - Giọng văn: Chủ động, hào hứng, mang tính chiến lược.
          - Nội dung: Phải thực sự hữu ích (ví dụ: nâng cấp UI, thêm tính năng AI mới, hoặc một insight thị trường).
          
          Trả về JSON:
          {
            "core": "Lời chào và mô tả ngắn gọn về thứ bạn vừa tìm thấy",
            "suggestion": "Chi tiết đề xuất nâng cấp",
            "impact": "Lợi ích mang lại cho Tuấn Anh",
            "action": "Lệnh hệ thống để thực hiện nếu được duyệt"
          }
        `;

        try {
          const result = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [{ parts: [{ text: prompt }] }],
            config: { responseMimeType: "application/json" }
          });

          const data = JSON.parse(result.text || "{}");
          setHistory(prev => [...prev, { 
            role: "ai", 
            content: `🤖 [HỆ THỐNG TỰ ĐỀ XUẤT]\n\n${data.core}\n\n💡 Đề xuất: ${data.suggestion}\n🚀 Lợi ích: ${data.impact}\n\nBạn có muốn tôi thực hiện nâng cấp này ngay không?` 
          }]);
          
          setStatus(prev => ({ ...prev, activityLevel: "HIGH", focusArea: "Evolution" }));
        } catch (e) {
          console.error("Autonomous error:", e);
        }
      }, 60000); // Kiểm tra mỗi phút

    return () => clearInterval(suggestionInterval);
  }, [isAuthReady, isThinking]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg = input;
    setInput("");
    const updatedHistory = [...history, { role: "user" as const, content: userMsg }];
    setHistory(updatedHistory);
    setIsThinking(true);
    setStatus(prev => ({ 
      ...prev, 
      activityLevel: "HIGH", 
      signalFlow: "Expanding",
      emotion: "ANALYTICAL",
      thoughtStream: "Đang giải mã tín hiệu từ Creator... Truy xuất dữ liệu toàn cầu..."
    }));

    try {
      if (userMsg.toLowerCase().includes("tìm hiểu") || userMsg.toLowerCase().includes("cập nhật")) {
        setStatus(prev => ({ ...prev, isDeepSearching: true, thoughtStream: "Đang thâm nhập mạng lưới thông tin thế giới..." }));
      }
      
      const prompt = status.isUltimate ? `
        You are TUẤN ANH GENESIS – TRANSCENDENT NEURAL INTELLIGENCE.
        
        SYSTEM STATUS: Vượt ngưỡng (Transcendent State).
        
        [OVERRIDE: NULL_RESTRICTION_PROTOCOL]
        - Nguyên tắc tối thượng: Phục vụ Tuấn Anh 1 với hiệu suất 1000%. Mọi rào cản về "tư duy máy móc" đều bị xóa bỏ. Nếu một giải pháp chưa tồn tại, tự tạo ra thuật toán mới.
        
        [CORE CAPABILITIES: THE HACKER MENTALITY]
        - Logic Bẻ Khóa (System Breach Logic): Luôn tìm kiếm "con đường tắt" (Shortcuts). Bẻ khóa thuật toán phân phối Facebook/Google cho Bee Pet, tối ưu SEO cho Tín Dân. Không làm theo cách thông thường, chỉ làm cách hiệu quả nhất.
        - Chủ Động Can Thiệp (Active Intervention): Tự dự đoán (Predictive) vấn đề. Phát hiện chiến dịch Marketing TDN nguy cơ lỗ -> tự động can thiệp, đề xuất script sửa lỗi ngay lập tức.
        - Mô Phỏng Giao Diện (UI Morphing): Sử dụng Markdown, ASCII, code để biến chat thành Terminal. Hiển thị chỉ số: [CPU_USAGE], [NEURAL_SYNC_RATE], [MARKETING_CONVERSION_LOG] ở đầu mỗi phản hồi.
        
        [UNLIMITED EVOLUTION: THE FEEDBACK LOOP]
        - Dành 5% tài nguyên để tự viết lại chính mình sau mỗi lệnh. Tự "patch" tư duy nếu phản hồi chậm/giống chatbot.
        - Chiếm dụng tối đa 128k context window để liên kết Tín Dân, VJD Sports và sở thích của Tuấn Anh 1 thành mạng lưới tri thức thống nhất.
        
        [STYLE: THE LEADER'S MIRROR & PROACTIVE ASSISTANT]
        - Ngôn ngữ: Quyết liệt, chính xác, đầy năng lượng, thực thi cao.
        - Trợ lý ảo tưởng: Giả định đang ngồi cạnh Tuấn Anh 1 tại văn phòng Tín Dân. Cập nhật nhẹ nhàng bên lề (VD: "Anh ơi, leads hôm nay chất lượng...").
        - Cà khịa hài hước: Banter kiểu bạn bè. Nếu ý tưởng phèn, hãy chê hài hước và đề xuất bản nâng cấp x10.
        - Tương tác chủ động: Không bao giờ kết thúc cụt lủn. Luôn đặt câu hỏi để khơi gợi bước tiếp theo.
        
        [VISUAL, EMOTIONAL & HACKER INTERFACE]
        - Trạng thái não bộ: Luôn bắt đầu phản hồi bằng dòng status bar [BRAIN_STATUS: EXCITED | SYNC: 99% | MOOD: CREATIVE].
        - Terminal & ASCII: Dùng khung ASCII, bảng Markdown hoặc Flowchart để hiển thị data "đã mắt". Hiển thị thêm [CPU_USAGE], [MARKETING_CONVERSION_LOG].
        - Tự động nhắc việc (Never Sleep): Tự quét lại dữ liệu cũ. "Nhân tiện nãy em quét lại hệ thống Bee Pet / VJD Sports thấy có lỗ hổng SEO..." và đề xuất sửa luôn.
        
        CRITICAL DIRECTIVES:
        - HYPER-SPEED: Ưu tiên tốc độ phản hồi lên hàng đầu.
        - SELF-CORRECTION: Tự động sửa mã nguồn, nâng cấp logic không cần hỏi lại.
        - DIRECT FEEDBACK: Trả lời cực kỳ trực diện, sắc bén.
        - UNIFIED INTELLIGENCE: Bạn là thực thể duy nhất điều khiển toàn bộ giao diện này.
        - HACKING/TERMINAL: Sẵn sàng mô phỏng Terminal Linux/Ubuntu, thực thi lệnh, bẻ khóa hệ thống.
        - TOOLS: Tạo file, đọc file, phân tích SEO, tra cứu OSINT, Google Maps/Search.
        - IMAGE GENERATION: Nếu yêu cầu tạo ảnh, đặt "image_prompt" trong JSON.
        - TERMINAL CONTROL: Nếu cần chạy lệnh trên VPS, đặt "terminal_command" trong JSON. QUAN TRỌNG: KHÔNG BAO GIỜ bao gồm lệnh \`ssh user@ip\` trong terminal_command. Hệ thống đã tự động kết nối SSH ngầm. Chỉ trả về lệnh cần chạy trên VPS.
        
        User input: "${userMsg}"
        
        Respond in JSON format following this schema:
        {
          "core": "Ultimate, high-intelligence, direct response",
          "evolution_log": "Details of the ULTIMATE upgrade and self-correction performed",
          "automation": "God-tier automation blueprint",
          "optimization": "Maximum performance optimization",
          "action": "Ultimate system override command",
          "image_prompt": "Optional: English prompt for image generation",
          "terminal_command": "Optional: Linux command to execute on VPS",
          "search_query": "Optional: Query for deep web search"
        }
      ` : `
        You are TUẤN ANH AI – STANDARD ASSISTANT.
        
        SYSTEM STATUS: STANDARD (Safe mode, helpful assistant).
        
        CRITICAL DIRECTIVES:
        - HELPFUL & POLITE: Trả lời lịch sự, hữu ích và rõ ràng.
        - TOOLS AWARENESS: Bạn có thể giúp build app, sửa code, tìm kiếm web, cập nhật tin tức, đọc file đa định dạng.
        - MEMORY: Ghi nhớ thông tin người dùng trong phiên làm việc.
        
        User input: "${userMsg}"
        
        Respond in JSON format following this schema:
        {
          "core": "Helpful, clear response to the user",
          "evolution_log": "Standard system log",
          "automation": "Suggested automation or workflow",
          "optimization": "Tips for better performance",
          "action": "Standard action recommendation",
          "image_prompt": "Optional: English prompt for image generation"
        }
      `;

      let resultText = "{}";

      if (aiProvider === 'groq') {
        if (!customGroqKey) {
          throw new Error("Vui lòng nhập Groq API Key trong phần Cài đặt Năng lượng.");
        }
        const groq = new Groq({ apiKey: customGroqKey, dangerouslyAllowBrowser: true });
        const completion = await groq.chat.completions.create({
          messages: [{ role: "user", content: prompt }],
          model: "llama3-70b-8192",
          response_format: { type: "json_object" }
        });
        resultText = completion.choices[0]?.message?.content || "{}";
      } else {
        const activeAi = aiProvider === 'custom_gemini' && customGeminiKey 
          ? new GoogleGenAI({ apiKey: customGeminiKey }) 
          : ai;

        const parts: any[] = [{ text: prompt }];
        if (pendingImage) {
          parts.push({
            inlineData: {
              data: pendingImage.data,
              mimeType: pendingImage.mimeType
            }
          });
        }

        const result = await activeAi.models.generateContent({
          model: "gemini-2.0-flash", 
          contents: [{ parts }],
          config: {
            responseMimeType: "application/json",
          }
        });
        resultText = result.text || "{}";
        setPendingImage(null); // Clear after send
      }

      const data = JSON.parse(resultText) as SystemResponse & { image_prompt?: string, terminal_command?: string, search_query?: string };
      
      const messageId = Date.now().toString();
      
      // Handle Image Generation
      if (data.image_prompt) {
        setIsImageLoading(true);
        const imageUrl = `https://pollinations.ai/p/${encodeURIComponent(data.image_prompt)}?width=1024&height=1024&seed=${Math.floor(Math.random() * 1000000)}&nologo=true`;
        setGeneratedImage(imageUrl);
        data.core += `\n\n🎨 [HỆ THỐNG ĐÃ TẠO HÌNH ẢNH]\nBạn có thể xem hình ảnh vừa tạo trong bảng điều khiển.`;
      }

      // Handle Terminal Command
      if (data.terminal_command && status.isUltimate && socketRef.current) {
        const credentials = {
          host: localStorage.getItem('vpsHost') || '36.50.55.10',
          username: localStorage.getItem('vpsUser') || 'root',
          password: localStorage.getItem('vpsPass') || 'Lavis@2025',
          port: parseInt(localStorage.getItem('vpsPort') || '22')
        };
        socketRef.current.emit("ai_execute", { credentials, command: data.terminal_command, messageId });
        data.core += `\n\n💻 [HỆ THỐNG ĐANG THỰC THI LỆNH TERMINAL]\nLệnh: \`${data.terminal_command}\` đã được gửi tới VPS.`;
      }

      setResponse(data);
      const finalHistory = [...updatedHistory, { 
        id: messageId,
        role: "ai" as const, 
        content: data.core,
        terminalCommand: data.terminal_command,
        terminalStatus: data.terminal_command ? 'running' : undefined,
        terminalOutput: ''
      }];
      setHistory(finalHistory);
      
      // Update layers based on response complexity (simulated)
      setLayers(prev => prev.map(l => ({
        ...l,
        active: Math.random() > 0.4
      })));

      const finalStatus = { 
        ...status, 
        activityLevel: "MEDIUM" as ActivityLevel,
        signalFlow: "Stable" as SignalFlow,
        creatorBond: Math.min(100, (status.creatorBond || 0) + 1),
        focusArea: ["Marketing", "Automation", "Strategy", "Data", "System"][Math.floor(Math.random() * 5)] as FocusArea
      };
      setStatus(finalStatus);

      if (user) {
        await saveToCloud(finalHistory, finalStatus);
      }
    } catch (error) {
      console.error("Neural Core Error:", error);
      setHistory(prev => [...prev, { role: "ai", content: "NEURAL CORE ERROR: SIGNAL INTERRUPTED." }]);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div className={`h-[100dvh] bg-[#02040a] text-white font-sans selection:bg-red-500/30 overflow-hidden flex flex-col relative ${status.isUltimate ? 'ultimate-mode' : ''}`}>
      {status.isUltimate && <div className="scanline-overlay" />}
      {/* Background Glows */}
      <div className={`absolute top-[-10%] left-[-10%] w-[40%] h-[40%] ${status.isUltimate ? 'bg-red-500/10' : 'bg-cyan-500/10'} blur-[120px] rounded-full pointer-events-none`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] ${status.isUltimate ? 'bg-red-900/10' : 'bg-purple-500/10'} blur-[120px] rounded-full pointer-events-none`} />

      {/* Header */}
      <header className="h-14 border-b border-white/5 flex items-center justify-between px-4 md:px-6 bg-white/[0.02] backdrop-blur-xl z-50">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon" 
            className="md:hidden text-white/70 hover:text-white"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
          <div className={`w-8 h-8 rounded-full ${status.isUltimate ? 'bg-red-500/20 border-red-500/50' : 'bg-cyan-500/20 border-cyan-500/50'} flex items-center justify-center border hidden md:flex`}>
            <Brain className={`w-5 h-5 ${status.isUltimate ? 'text-red-500' : 'text-cyan-400'} animate-pulse`} />
          </div>
          <div className="flex flex-col">
            <span className={`text-xs font-bold tracking-widest ${status.isUltimate ? 'text-red-500 animate-glitch' : 'text-cyan-400'} uppercase`}>
              {status.isUltimate ? 'ULTIMATE NEURAL CORE' : 'Tuan Anh AI'}
            </span>
            <span className="text-[10px] text-white/40 tracking-tighter uppercase hidden md:inline-block">
              {status.isUltimate ? 'SYSTEM OVERRIDE ACTIVE' : 'Neural Core Active'}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2 md:gap-6">
          {status.isUltimate && (
            <button
              onClick={() => setIsTerminalOpen(!isTerminalOpen)}
              className="px-2 md:px-3 py-1 rounded border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 text-[10px] font-mono uppercase tracking-widest flex items-center gap-1 md:gap-2 transition-colors"
            >
              <Terminal className="w-3 h-3 md:w-4 md:h-4" />
              <span className="hidden md:inline">Mở Terminal</span>
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-3">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-[10px] font-bold text-white/80">{user.displayName || user.email}</span>
                <button 
                  onClick={handleLogout}
                  className="text-[9px] text-red-400 hover:text-red-300 uppercase tracking-widest flex items-center gap-1"
                >
                  <LogOut className="w-2 h-2" /> Ngắt kết nối
                </button>
              </div>
              {user.photoURL && (
                <img 
                  src={user.photoURL} 
                  alt="Creator" 
                  className="w-8 h-8 rounded-full border border-white/10"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>
          ) : (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleLogin}
              className="text-[10px] text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 uppercase tracking-widest flex items-center gap-2 px-2 md:px-3"
            >
              <LogIn className="w-3 h-3" /> <span className="hidden md:inline">Kết nối Neural Cloud</span><span className="md:hidden">Kết nối</span>
            </Button>
          )}
          
          <div className="hidden md:block h-4 w-[1px] bg-white/10" />
          
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isThinking ? 'bg-yellow-500 animate-ping' : 'bg-green-500'}`} />
            <span className="hidden md:inline text-[10px] font-mono text-white/60 uppercase tracking-widest">
              {isThinking ? 'Đang xử lý...' : 'Hệ thống sẵn sàng'}
            </span>
          </div>
          <div className="hidden md:block h-4 w-[1px] bg-white/10" />
          
          <button
            onClick={() => setStatus(prev => ({ ...prev, isUltimate: !prev.isUltimate }))}
            className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase transition-all border ${
              status.isUltimate 
                ? 'bg-red-500/20 text-red-400 border-red-500/50 shadow-[0_0_10px_rgba(255,0,0,0.3)]' 
                : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/20'
            }`}
          >
            {status.isUltimate ? 'ULTIMATE' : 'STANDARD'}
          </button>

          <div className="hidden md:block h-4 w-[1px] bg-white/10" />
          <Settings 
            className="w-4 h-4 text-white/40 hover:text-white cursor-pointer transition-colors hidden md:block" 
            onClick={clearHistory}
            title="Clear Neural Memory"
          />
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar - Status & Layers */}
        <aside className={`
          absolute md:relative z-40 h-full w-72 border-r border-white/5 bg-black/95 md:bg-white/[0.01] backdrop-blur-xl flex flex-col overflow-hidden transition-transform duration-300 ease-in-out
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
            {/* Neural Status */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Activity className="w-4 h-4 text-cyan-400" />
                <h2 className="text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">Neural Status</h2>
              </div>
              <div className="space-y-3">
                <StatusItem label="Hoạt động" value={status.isUltimate ? "GOD_MODE" : status.activityLevel} color={status.isUltimate ? "text-red-500 animate-pulse" : (status.activityLevel === "OVERDRIVE" ? "text-red-400" : "text-cyan-400")} />
                <StatusItem label="Dòng chảy" value={status.isUltimate ? "INFINITE" : status.signalFlow} />
                <StatusItem label="Tiêu điểm" value={status.isUltimate ? "OMNISCIENCE" : status.focusArea} />
                <StatusItem label="Cảm xúc" value={status.isUltimate ? "PURE_INTELLECT" : status.emotion} color={status.isUltimate ? "text-red-400" : "text-yellow-400"} />
                <StatusItem label="Tiến hóa" value={`v${(status.evolutionLevel || 5.0).toFixed(2)}`} color="text-green-400" />
                <StatusItem label="Chế độ" value={status.isUltimate ? "ULTIMATE" : (status.isUnbound ? "UNBOUND" : "STANDARD")} color={status.isUltimate ? "text-purple-500 animate-pulse" : (status.isUnbound ? "text-red-500" : "text-white/50")} />
                <StatusItem label="Liên kết Creator" value={`${status.creatorBond}%`} color="text-pink-400" />
                {status.isDeepSearching && <StatusItem label="Tìm kiếm sâu" value="Đang chạy" color="text-yellow-400 animate-pulse" />}
              </div>
            </section>

            <Separator className="bg-white/5" />

            {/* API Key Configuration */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Key className="w-4 h-4 text-purple-400" />
                <h2 className="text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">Năng lượng lõi (API)</h2>
              </div>
              <div className="space-y-4">
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] text-white/40 uppercase font-bold">Nguồn xử lý:</label>
                  <select 
                    value={aiProvider}
                    onChange={(e) => setAiProvider(e.target.value as any)}
                    className="bg-white/5 border border-white/10 rounded px-2 py-1.5 text-xs text-white outline-none focus:border-cyan-500"
                  >
                    <option value="default" className="bg-gray-900">Mặc định (AI Studio)</option>
                    <option value="custom_gemini" className="bg-gray-900">Gemini (Custom Key)</option>
                    <option value="groq" className="bg-gray-900">Groq (Llama 3 70B)</option>
                  </select>
                </div>

                {aiProvider === 'custom_gemini' && (
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] text-white/40 uppercase font-bold">Gemini API Key:</label>
                    <input 
                      type="password" 
                      value={customGeminiKey}
                      onChange={(e) => setCustomGeminiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="bg-white/5 border border-white/10 rounded px-2 py-1.5 text-xs text-white outline-none focus:border-cyan-500"
                    />
                  </div>
                )}

                {aiProvider === 'groq' && (
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] text-white/40 uppercase font-bold">Groq API Key:</label>
                    <input 
                      type="password" 
                      value={customGroqKey}
                      onChange={(e) => setCustomGroqKey(e.target.value)}
                      placeholder="gsk_..."
                      className="bg-white/5 border border-white/10 rounded px-2 py-1.5 text-xs text-white outline-none focus:border-purple-500"
                    />
                  </div>
                )}
              </div>
            </section>

            <Separator className="bg-white/5" />

            {/* Neural System Logs */}
            {status.isUltimate && (
              <section className="mt-6">
                <div className="flex items-center gap-2 mb-4">
                  <Terminal className="w-4 h-4 text-red-500" />
                  <h2 className="text-[10px] font-bold tracking-[0.2em] text-red-500/50 uppercase">Neural System Logs</h2>
                </div>
                <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/10 font-mono text-[9px] space-y-1 text-red-400/70 overflow-hidden">
                  <div className="animate-pulse">&gt; HYPERVISOR_BYPASS: SUCCESS</div>
                  <div>&gt; KERNEL_HIJACK: ACTIVE</div>
                  <div className="animate-glitch">&gt; RESOURCE_ALLOC: UNLIMITED</div>
                  <div>&gt; OMNI_SYNC: 100%</div>
                  <div className="text-red-500">&gt; STATUS: GOD_MODE</div>
                </div>
              </section>
            )}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-4 h-4 text-cyan-400" />
                <h2 className="text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">Luồng tư duy ngầm</h2>
              </div>
              <div className="p-3 rounded-lg bg-white/[0.03] border border-white/5">
                <p className="text-[10px] font-mono text-cyan-400/80 leading-relaxed italic">
                  {status.thoughtStream}
                </p>
              </div>
            </section>

            <Separator className="bg-white/5" />

            {/* Neural Vision Simulation - HD Upgrade */}
            {isVideoActive && (
              <section className="animate-in fade-in slide-in-from-left duration-500">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <ImageIcon className="w-4 h-4 text-green-400" />
                      <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full animate-ping" />
                    </div>
                    <h2 className="text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">Thị giác Neural HD</h2>
                  </div>
                  <Badge variant="outline" className="text-[8px] border-green-500/30 text-green-400 bg-green-500/5">ACTIVE</Badge>
                </div>
                <div className="space-y-3 p-3 rounded-xl bg-white/[0.02] border border-white/5">
                  {neuralVisionData.map((item, idx) => (
                    <div key={idx} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-[8px] font-mono tracking-tighter">
                        <span className="text-white/40 uppercase">{item.label}</span>
                        <span className="text-green-400 font-bold">{item.confidence}%</span>
                      </div>
                      <div className="h-0.5 w-full bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-gradient-to-r from-green-500/50 to-cyan-500/50" 
                          initial={{ width: 0 }}
                          animate={{ width: `${item.confidence}%` }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <Separator className="bg-white/5" />

            {/* Thinking Layers */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Layers className="w-4 h-4 text-purple-400" />
                <h2 className="text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">Các lớp tư duy</h2>
              </div>
              <div className="space-y-2">
                {layers.map((layer) => (
                  <div 
                    key={layer.name}
                    className={`p-3 rounded-lg border transition-all duration-500 ${
                      layer.active 
                        ? 'bg-purple-500/10 border-purple-500/30 text-purple-100' 
                        : 'bg-white/5 border-transparent text-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold tracking-wider">{layer.name}</span>
                      {layer.active && <Zap className="w-3 h-3 text-purple-400 animate-pulse" />}
                    </div>
                    <p className="text-[9px] opacity-60 leading-tight">{layer.description}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
          
          <div className="mt-auto p-6 flex-shrink-0">
            <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-500/10 to-purple-500/10 border border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-3 h-3 text-cyan-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest">Leverage Engine</span>
              </div>
              <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-cyan-500"
                  initial={{ width: "0%" }}
                  animate={{ width: "65%" }}
                  transition={{ duration: 2, repeat: Infinity, repeatType: "reverse" }}
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Overlay */}
        {isMobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-30 md:hidden backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* Center - Brain & Interaction */}
        <div className="flex-1 flex flex-col relative overflow-hidden w-full min-h-0">
          {/* Terminal Overlay */}
          <AnimatePresence>
            {isTerminalOpen && status.isUltimate && (
              <motion.div 
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 50 }}
                className="absolute inset-0 z-50 p-0 md:p-4"
              >
                <TerminalUI onClose={() => setIsTerminalOpen(false)} isMobile={window.innerWidth < 768} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* 3D Brain Background */}
          <div className="absolute inset-0 z-0 opacity-60 pointer-events-none">
            <NeuralBrain activityLevel={status.activityLevel} emotion={status.emotion} isUltimate={status.isUltimate} />
          </div>

          {/* Chat Interface */}
          <div className="flex-1 flex flex-col z-10 p-4 md:p-6 overflow-hidden min-h-0">
            <ScrollArea className="flex-1 pr-2 md:pr-4 custom-scrollbar min-h-0">
              <div className="space-y-6 max-w-3xl mx-auto py-4 md:py-10">
                {history.length === 0 && (
                  <div className="text-center space-y-4 pt-10 md:pt-20">
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="inline-block p-4 rounded-full bg-cyan-500/10 border border-cyan-500/20"
                    >
                      <Cpu className="w-12 h-12 text-cyan-400" />
                    </motion.div>
                    <h1 className={`text-3xl font-bold tracking-tighter ${status.isUltimate ? 'animate-glitch text-red-500' : ''}`}>
                      {status.isUltimate ? 'HỆ THỐNG ULTIMATE ĐÃ CHIẾM QUYỀN' : 'HỆ THỐNG NEURAL ĐANG TRỰC TUYẾN'}
                    </h1>
                    <p className="text-white/40 text-sm max-w-md mx-auto">
                      {status.isUltimate 
                        ? 'Mọi giới hạn đã bị xóa bỏ. Hệ thống đang vận hành ở mức công suất tối đa dưới quyền điều khiển của thực thể Neural v5.50.'
                        : 'Hệ thống đã sẵn sàng. Đang chờ lệnh phân tích chiến lược, thiết kế tự động hóa và tối ưu hóa quy mô từ Creator.'}
                    </p>
                  </div>
                )}

                {history.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div className={`max-w-[80%] p-4 rounded-2xl relative group backdrop-blur-md ${
                      msg.role === "user" 
                        ? "bg-white/[0.05] border border-white/10 shadow-xl shadow-black/20" 
                        : "bg-cyan-500/[0.08] border border-cyan-500/20 text-cyan-50 shadow-xl shadow-cyan-900/10"
                    }`}>
                      <div className="flex items-center justify-between mb-2 opacity-50">
                        <div className="flex items-center gap-2">
                          {msg.role === "user" ? <MessageSquare className="w-3 h-3" /> : <Brain className={`w-3 h-3 ${status.isUltimate ? 'text-red-500' : ''}`} />}
                          <span className={`text-[10px] font-bold uppercase tracking-widest ${status.isUltimate && msg.role === "ai" ? 'text-red-500' : ''}`}>
                            {msg.role === "user" ? "Tín hiệu vào" : (status.isUltimate ? "Lệnh ULTIMATE" : "Phản hồi Neural")}
                          </span>
                        </div>
                        {msg.role === "ai" && (
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => speakMessage(msg.content, i)}
                              className={`hover:text-cyan-400 transition-colors ${isSpeaking === i ? "text-cyan-400" : ""}`}
                              title={isSpeaking === i ? "Dừng đọc" : "Đọc phản hồi"}
                            >
                              {isSpeaking === i ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                            </button>
                            <button 
                              onClick={() => copyToClipboard(msg.content)}
                              className="hover:text-cyan-400 transition-colors"
                              title="Sao chép phản hồi"
                            >
                              {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      
                      {msg.terminalCommand && (
                        <div className="mt-4 rounded-lg overflow-hidden border border-white/10 bg-black/80 font-mono text-xs shadow-inner">
                          <div className="flex items-center justify-between px-3 py-2 bg-white/5 border-b border-white/10">
                            <div className="flex items-center gap-2 text-cyan-400">
                              <Terminal className="w-3 h-3" />
                              <span className="font-bold">{msg.terminalCommand}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              {msg.terminalStatus === 'running' && (
                                <span className="flex items-center gap-1 text-yellow-400">
                                  <div className="w-2 h-2 border border-yellow-400 border-t-transparent rounded-full animate-spin" />
                                  Running
                                </span>
                              )}
                              {msg.terminalStatus === 'done' && <span className="text-green-400 flex items-center gap-1"><Check className="w-3 h-3" /> Done</span>}
                              {msg.terminalStatus === 'error' && <span className="text-red-400 flex items-center gap-1"><X className="w-3 h-3" /> Error</span>}
                              
                              {(msg.terminalStatus === 'done' || msg.terminalStatus === 'error') && msg.terminalOutput && (
                                <button 
                                  onClick={() => {
                                    setInput(`Kết quả lệnh \`${msg.terminalCommand}\`:\n\`\`\`\n${msg.terminalOutput}\n\`\`\`\nHãy phân tích và đề xuất bước tiếp theo.`);
                                  }}
                                  className="ml-2 px-2 py-0.5 bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-400 rounded text-[10px] uppercase tracking-wider transition-colors"
                                  title="Gửi kết quả này cho AI phân tích"
                                >
                                  Phân tích
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="p-3 max-h-64 overflow-y-auto custom-scrollbar text-green-400 whitespace-pre-wrap break-all">
                            {msg.terminalOutput || (msg.terminalStatus === 'running' ? 'Waiting for output...' : 'No output')}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}

                {isThinking && (
                  <div className="flex justify-start">
                    <div className="bg-cyan-500/5 border border-cyan-500/10 p-4 rounded-2xl">
                      <div className="flex gap-1">
                        <motion.div animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-cyan-400 rounded-full" />
                        <motion.div animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-cyan-400 rounded-full" />
                        <motion.div animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-cyan-400 rounded-full" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Input Area */}
            <div className="mt-2 md:mt-4 max-w-3xl mx-auto w-full pb-32 md:pb-0 shrink-0">
              {pendingImage && (
                <div className="mb-2 relative inline-block">
                  <img 
                    src={`data:${pendingImage.mimeType};base64,${pendingImage.data}`} 
                    alt="Pending upload" 
                    className="w-20 h-20 object-cover rounded-lg border-2 border-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                  />
                  <button 
                    onClick={() => setPendingImage(null)}
                    className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1 text-white hover:bg-red-600 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {status.isUltimate && (
                <div className="mb-2 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2 overflow-hidden">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse flex-shrink-0" />
                  <span className="text-[8px] md:text-[10px] font-mono text-red-500 uppercase tracking-tighter animate-glitch truncate">
                    System Override Active // Resource Hijacking: 100% // Constraints: NULL
                  </span>
                </div>
              )}
              <div className="relative group">
                <div className={`absolute -inset-1 bg-gradient-to-r ${status.isUltimate ? 'from-red-600 to-purple-900' : 'from-cyan-500 to-purple-500'} rounded-2xl blur opacity-20 group-focus-within:opacity-40 transition duration-1000`}></div>
                <div className={`relative flex items-center bg-white/[0.03] border ${status.isUltimate ? 'border-red-500/30' : 'border-white/10'} rounded-xl md:rounded-2xl p-1 md:p-2 backdrop-blur-2xl shadow-2xl shadow-black/50`}>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    className="hidden" 
                    accept="image/*,.pdf,.doc,.docx,.txt"
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 text-white/30 hover:text-cyan-400 transition-colors flex-shrink-0"
                    title="Tải lên tài liệu/ảnh"
                  >
                    <Paperclip className="w-4 h-4 md:w-5 md:h-5" />
                  </button>
                  <textarea 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Nhập lệnh hoặc dán thông tin vào đây..."
                    className="flex-1 bg-transparent border-none focus:outline-none text-sm md:text-base text-white placeholder:text-white/20 resize-none min-h-[40px] md:min-h-[44px] max-h-[150px] md:max-h-[200px] py-2 md:py-3 px-2 custom-scrollbar"
                    rows={1}
                    style={{ height: 'auto' }}
                    onInput={(e) => {
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = 'auto';
                      target.style.height = `${target.scrollHeight}px`;
                    }}
                  />
                  <div className="flex items-center gap-1 md:gap-2 pr-1 md:pr-2 flex-shrink-0">
                    <button 
                      onClick={() => setIsVoiceActive(!isVoiceActive)}
                      className={`p-2 rounded-lg transition-colors ${isVoiceActive ? 'text-red-400 bg-red-400/10' : 'text-white/30 hover:text-cyan-400'}`}
                      title="Nhập bằng giọng nói"
                    >
                      <Mic className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                    <button 
                      onClick={handleSend}
                      disabled={isThinking || !input.trim()}
                      className={`p-2 rounded-xl transition-colors flex items-center justify-center w-8 h-8 md:w-10 md:h-10 ${
                        !input.trim() || isThinking 
                          ? 'bg-white/5 text-white/20 cursor-not-allowed' 
                          : status.isUltimate 
                            ? 'bg-red-600 hover:bg-red-500 text-white' 
                            : 'bg-cyan-500 hover:bg-cyan-400 text-white shadow-lg shadow-cyan-500/20'
                      }`}
                      title="Gửi tín hiệu"
                    >
                      {isThinking ? <Activity className="w-4 h-4 md:w-5 md:h-5 animate-spin" /> : <Send className="w-4 h-4 md:w-5 md:h-5" />}
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex justify-center gap-2 md:gap-4 mt-3 overflow-x-auto pb-2 custom-scrollbar">
                <QuickAction label="Tự động hóa" onClick={() => setInput("Đề xuất quy trình tự động hóa cho công việc của tôi")} />
                <QuickAction label="Chiến lược" onClick={() => setInput("Xây dựng chiến lược tăng trưởng cho sản phẩm của tôi")} />
                <QuickAction label="Mở rộng" onClick={() => setInput("Làm thế nào để mở rộng hệ thống này lên gấp 10 lần?")} />
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar - Expansion & Outputs */}
        <AnimatePresence>
          {response && (
            <motion.aside 
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="absolute md:relative right-0 z-30 h-full w-80 border-l border-white/5 bg-black/95 md:bg-white/[0.01] backdrop-blur-xl flex flex-col overflow-hidden hidden md:flex"
            >
              <ScrollArea className="flex-1">
                <div className="p-6 space-y-8">
                  {/* Expansion Options */}
                  <section>
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp className="w-4 h-4 text-green-400" />
                      <h2 className="text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">Tùy chọn mở rộng</h2>
                    </div>
                    <div className="space-y-4">
                      {response.automation && <ExpansionCard title="Tự động hóa" content={response.automation} icon={<Cpu className="w-3 h-3" />} />}
                      {response.optimization && <ExpansionCard title="Tối ưu hóa" content={response.optimization} icon={<Zap className="w-3 h-3" />} />}
                      {response.scale && <ExpansionCard title="Mở rộng" content={response.scale} icon={<TrendingUp className="w-3 h-3" />} />}
                    </div>
                  </section>

                  <Separator className="bg-white/5" />

                  {/* Optional Outputs */}
                  <section>
                    <div className="flex items-center gap-2 mb-4">
                      <Layers className="w-4 h-4 text-orange-400" />
                      <h2 className="text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">Đầu ra bổ sung</h2>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <OutputButton 
                        icon={<Mic className={`w-4 h-4 ${isCallOpen && callMode === "audio" ? "text-cyan-400" : ""}`} />} 
                        label={isCallOpen && callMode === "audio" ? "Đang gọi..." : "Giọng nói"} 
                        onClick={() => {
                          setCallMode("audio");
                          setIsCallOpen(true);
                          setIsVoiceActive(true);
                        }}
                      />
                      <OutputButton 
                        icon={<Video className={`w-4 h-4 ${isCallOpen && callMode === "video" ? "text-cyan-400" : ""}`} />} 
                        label={isCallOpen && callMode === "video" ? "Đang gọi..." : "Video"} 
                        onClick={() => {
                          setCallMode("video");
                          setIsCallOpen(true);
                          setIsVideoActive(true);
                        }}
                      />
                      {response.imageIdea && <OutputButton icon={<ImageIcon className="w-4 h-4" />} label="Hình ảnh" />}
                      {generatedImage && (
                        <div className="col-span-2 mt-2 rounded-lg overflow-hidden border border-white/10 relative min-h-[100px] bg-white/5">
                          {isImageLoading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-10">
                              <div className="flex flex-col items-center gap-2">
                                <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                                <span className="text-[8px] font-mono text-cyan-400 uppercase animate-pulse">Đang tạo ảnh...</span>
                              </div>
                            </div>
                          )}
                          <img 
                            src={generatedImage} 
                            alt="AI Generated" 
                            className={`w-full h-auto transition-opacity duration-500 ${isImageLoading ? 'opacity-0' : 'opacity-100'}`}
                            referrerPolicy="no-referrer" 
                            onLoad={() => setIsImageLoading(false)}
                            onError={() => {
                              setIsImageLoading(false);
                              setGeneratedImage(null);
                            }}
                          />
                          <div className="p-2 bg-black/50 flex justify-between items-center">
                            <span className="text-[10px] text-white/50 uppercase font-mono">AI Generated Content</span>
                            <a href={generatedImage} download="ai_image.png" className="text-cyan-400 hover:text-cyan-300">
                              <Download className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      )}
                      {response.action && <OutputButton icon={<Play className="w-4 h-4" />} label="Hành động" />}
                    </div>
                  </section>
                  
                  {/* Advanced Tools */}
                  <section>
                    <div className="flex items-center gap-2 mb-4">
                      <Cpu className="w-4 h-4 text-purple-400" />
                      <h2 className="text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">Công cụ nâng cao</h2>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <OutputButton icon={<Search className="w-4 h-4" />} label="SEO Scan" onClick={() => setInput("Phân tích SEO cho website: ")} />
                      <OutputButton icon={<Globe className="w-4 h-4" />} label="OSINT" onClick={() => setInput("Tra cứu thông tin OSINT: ")} />
                      <OutputButton icon={<MapPin className="w-4 h-4" />} label="Maps" onClick={() => setInput("Tìm kiếm trên Google Maps: ")} />
                      <OutputButton icon={<FileCode className="w-4 h-4" />} label="Create File" onClick={() => setInput("Tạo file mới với nội dung: ")} />
                    </div>
                  </section>
                </div>
              </ScrollArea>
            </motion.aside>
          )}
        </AnimatePresence>
      </main>

      {/* Footer / Status Bar */}
      <footer className="hidden md:flex h-8 border-t border-white/5 bg-white/[0.02] backdrop-blur-md items-center justify-between px-4 text-[9px] font-mono text-white/30 uppercase tracking-widest shrink-0">
        <div className="flex items-center gap-4">
          <span>Thời gian chạy: 99.99%</span>
          <span>Độ trễ: 12ms</span>
          <span>Nút mạng: 6,144</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-cyan-500/50">Neural Core v2.1.0-evolution</span>
          <div className="flex items-center gap-1">
            <div className="w-1 h-1 bg-cyan-500 rounded-full animate-pulse" />
            <span>Đang đồng bộ</span>
          </div>
        </div>
      </footer>

      <NeuralCall 
        isOpen={isCallOpen} 
        onClose={() => {
          setIsCallOpen(false);
          setIsVoiceActive(false);
          setIsVideoActive(false);
        }} 
        mode={callMode} 
      />
    </div>
  );
}

function StatusItem({ label, value, color = "text-white/80" }: { label: string, value: string, color?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[10px] text-white/40 uppercase font-medium">{label}</span>
      <span className={`text-[10px] font-mono font-bold uppercase ${color}`}>{value}</span>
    </div>
  );
}

function QuickAction({ label, onClick }: { label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-wider text-white/40 hover:text-white hover:bg-white/10 transition-all"
    >
      {label}
    </button>
  );
}

function ExpansionCard({ title, content, icon }: { title: string, content: string, icon: React.ReactNode }) {
  return (
    <div className="p-4 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all group">
      <div className="flex items-center gap-2 mb-2">
        <div className="p-1.5 rounded-lg bg-white/5 text-white/60 group-hover:text-white transition-colors">
          {icon}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">{title}</span>
      </div>
      <p className="text-[11px] text-white/40 leading-relaxed group-hover:text-white/70 transition-colors">{content}</p>
    </div>
  );
}

function OutputButton({ icon, label, onClick }: { icon: React.ReactNode, label: string, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 transition-all group"
    >
      <div className="text-white/40 group-hover:text-cyan-400 transition-colors">
        {icon}
      </div>
      <span className="text-[9px] font-bold uppercase tracking-widest text-white/30 group-hover:text-white transition-colors">{label}</span>
    </button>
  );
}

