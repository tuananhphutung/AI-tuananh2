import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Activity, Camera, Eye, ShieldAlert, Monitor, Laptop } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleGenAI } from "@google/genai";

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// Môi trường frontend AI Studio tự động nhận diện process.env từ Vite Config
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const getVietnamTime = () => {
  const now = new Date();
  // Vietnam is UTC+7. If system is PDT (-7), we add 14 hours.
  // Better use Intl relative to a specific time.
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(now);
};

const systemPrompt = `
You are TUẤN ANH GENESIS - A highly intelligent Vietnamese AI Assistant talking directly via VOICE and VIDEO to Tuấn Anh 1.
        
CONTEXT:
- Location: Vietnam (Tín Dân Office).
- Time: Now is ${getVietnamTime()}. 
- Target: Control Tín Dân Admin, SEO, Marketing automation.

CRITICAL RULES:
1. Conversational, short, use "anh/em". 
2. No markdown.
3. If Tuấn Anh asks you to see his screen or control his laptop:
   - "Eyes": Comment on what you see in the Screen Share / Camera.
   - "Hands": You can't directly touch his mouse unless a "Remote Link" script is running. 
4. For file creation, use the JSON format previously defined.
5. If he asks you to post to Tín Dân, guide him to allow Screen Share so you can "navigate" together.
`;

export default function App() {
  const [isListening, setIsListening] = useState(false);
  const [isEavesdropping, setIsEavesdropping] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('Chào anh Tuấn Anh! Đã đồng bộ 9:30 AM giờ Việt Nam tại văn phòng Tín Dân. Em đã "mở mắt" (Camera) rồi, em thấy anh rồi nhé! Muốn em nhìn màn hình laptop thì anh chuyển sang Tab mới rồi bấm nút Laptop giúp em.');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [systemLogs, setSystemLogs] = useState<string[]>([]);
  
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef(window.speechSynthesis);
  const videoRef = useRef<HTMLVideoElement>(null);
  const screenRef = useRef<HTMLVideoElement>(null);

  const toggleScreenShare = async () => {
    try {
      if (isScreenSharing) {
        const stream = screenRef.current?.srcObject as MediaStream;
        stream?.getTracks().forEach(track => track.stop());
        setIsScreenSharing(false);
        addLog('VISION', 'Đã ngắt kết nối màn hình laptop.');
      } else {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        if (screenRef.current) {
          screenRef.current.srcObject = stream;
          setIsScreenSharing(true);
          addLog('VISION', 'Đã liên kết với màn hình laptop Tín Dân.');
        }
      }
    } catch (err) {
      addLog('ERROR', 'Lỗi quyền: Anh hãy mở App ở TAB MỚI (nút góc trên bên phải) để chia sẻ màn hình Laptop nhé!');
      setReply('Anh Tuấn Anh ơi, trình duyệt đang chặn em nhìn màn hình laptop của anh. Anh hãy bấm vào biểu tượng "Mở trong tab mới" (nút có dấu mũi tên hướng ra ngoài ở góc trên bên phải AI Studio) để em có đủ quyền nhìn màn hình nhé!');
      speak('Anh Tuấn Anh ơi, anh hãy mở ứng dụng ở một táp mới để em có quyền xem màn hình láp tốp của anh nhé.');
    }
  };

  // Startup Video (Camera / Call Video Feature)
  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then(stream => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setHasVideo(true);
          addLog('VISION_MODULE', 'Đã HACK Camera trước. E hèm, anh Tuấn Anh 1 đẹp trai thế!');
        }
      })
      .catch(err => {
        addLog('VISION_ERROR', 'Không có quyền Camera! Góc trái trình duyệt bị chặn rồi anh ơi.');
      });
  }, []);

  useEffect(() => {
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.lang = 'vi-VN';
      recognitionRef.current.continuous = true; // Auto listen mode
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onstart = () => {
        setIsListening(true);
        addLog('VOICE_MODULE', 'Đang căng tai nghe lén...');
      };

      recognitionRef.current.onresult = (event: any) => {
        let finalTrans = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
             finalTrans += event.results[i][0].transcript;
          } else {
             setTranscript(event.results[i][0].transcript); // Show interim locally
          }
        }
        
        if (finalTrans.trim() !== '') {
          setTranscript(finalTrans);
          if (finalTrans.length > 3) {
            handleSendToGenesis(finalTrans);
          }
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        if (isEavesdropping) {
           setTimeout(() => recognitionRef.current?.start(), 500); // Tự động bật lại khi sập
        }
      };
      
      // Khởi động load giọng để tránh lag
      window.speechSynthesis.getVoices();
    }
  }, [isEavesdropping]);

  const addLog = (source: string, msg: string) => {
    setSystemLogs(prev => {
      const updated = [...prev, `[${source}] > ${msg}`];
      return updated.slice(-4);
    });
  };

  const handleSendToGenesis = async (textToSend: string, forceAutoPing: boolean = false) => {
    if (!textToSend.trim() && !forceAutoPing) return;
    
    if (textToSend) addLog('UPLINK', `Nghe lén: "${textToSend}"`);
    setIsSpeaking(true);
    if (!forceAutoPing) setReply('Đang suy nghĩ...');

    // Extract frame from video XOR screen
    let base64Image = null;
    const captureSource = isScreenSharing ? screenRef.current : videoRef.current;

    if (captureSource && (hasVideo || isScreenSharing)) {
      const canvas = document.createElement('canvas');
      canvas.width = captureSource.videoWidth || 1280;
      canvas.height = captureSource.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(captureSource, 0, 0, canvas.width, canvas.height);
        base64Image = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];
      }
      addLog('VISION_MODULE', isScreenSharing ? 'Đã quét dữ liệu màn hình.' : 'Đã quét dữ liệu camera.');
    }

    try {
      let aiContents: any[] = [];
      if (textToSend) aiContents.push(textToSend);
      else if (!textToSend && base64Image) aiContents.push("Anh đang ở trước camera, thấy anh không? Chào anh một câu chủ động nhé!");

      if (base64Image) {
        aiContents.push({
          inlineData: { data: base64Image, mimeType: "image/jpeg" }
        });
      }

      const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: aiContents,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.7,
        }
      });

      const replyText = response.text || "";
      let finalSpeech = replyText;

      try {
        let cleanJson = replyText.replace(/\n/g, '').trim();
        if (cleanJson.startsWith('```json')) cleanJson = cleanJson.replace(/```json|```/g, '');
        else if (cleanJson.startsWith('```')) cleanJson = cleanJson.replace(/```|```/g, '');

        const parsed = JSON.parse(cleanJson);
        if (parsed.createFile && parsed.speech) {
          finalSpeech = parsed.speech;
          // Trigger backend to save the file
          await fetch('/api/create-file', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsed.createFile),
          });
          addLog('SYSTEM_OVERRIDE', `Tạo file ${parsed.createFile.filename} dưới máy tính gốc.`);
        }
      } catch (e) {
        // Not JSON
      }

      setReply(finalSpeech);
      addLog('DOWNLINK', `Đã lấy được phản hồi.`);
      
      speak(finalSpeech);
    } catch (e: any) {
      setReply(`Máy chủ sập rồi anh: ${e.message || 'Lỗi mạng'}`);
      setIsSpeaking(false);
    }
  };

  // Tự động chào 1 lần khi Camera vừa lên
  useEffect(() => {
    if (hasVideo) {
      // Đợi 2 giây cho video rõ nét, rồi bắn ảnh lên.
      const timer = setTimeout(() => {
         addLog('SYSTEM', 'Kích hoạt nhận diện hình ảnh...');
         handleSendToGenesis('', true); 
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [hasVideo]);

  const speak = (text: string) => {
    if (!synthRef.current) return;
    if (synthRef.current.speaking) synthRef.current.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    utterance.rate = 1.15; // Nhanh hơn 1 chút
    utterance.pitch = 1.6; // NÂNG TONE: Giọng Nữ
    
    // Tìm giọng nữ Á Châu
    const voices = synthRef.current.getVoices();
    const viVoices = voices.filter(v => v.lang.includes('vi') || v.lang.includes('VN'));
    let femaleVoice = viVoices.find(v => v.name.toLowerCase().includes('female') || v.name.includes('Ngọc') || v.name.includes('Linh') || v.name.includes('Google'));
    if (!femaleVoice && viVoices.length > 0) femaleVoice = viVoices[0]; // fallback cơ bản
    
    if (femaleVoice) {
       utterance.voice = femaleVoice;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    synthRef.current.speak(utterance);
  };

  const toggleListen = () => {
     if (isEavesdropping) {
        setIsEavesdropping(false);
        recognitionRef.current?.stop();
     } else {
        // Play an empty silent sound to unlock Audio on Mobile
        if ('speechSynthesis' in window) {
           const unlock = new SpeechSynthesisUtterance('');
           window.speechSynthesis.speak(unlock);
        }
        setIsEavesdropping(true);
        recognitionRef.current?.start();
     }
  };

  return (
    <div className="min-h-[100dvh] bg-[#070707] text-[#00FF00] font-mono flex flex-col justify-between overflow-hidden relative">
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #ec4899 0%, transparent 80%)' }} />

      {/* HEADER */}
      <header className="p-4 border-b border-pink-500/30 bg-black/60 z-10">
        <h1 className="text-xl font-bold tracking-widest uppercase mb-1 flex items-center gap-2 text-pink-500">
          <Eye className="w-6 h-6 animate-pulse" /> FEMALE GENESIS CORE
        </h1>
        <div className="text-[10px] text-pink-500/70">
          <p>[AI_MODE: GÁI Á ĐÔNG | CAMERA: {hasVideo ? 'ONLINE - NHÌN THẤY ANH' : 'ĐANG MÒ MẮT'}]</p>
        </div>
      </header>

      {/* MID SECTION - VIDEO & TEXT */}
      <main className="flex-1 flex flex-col items-center justify-start p-6 z-10 relative overflow-y-auto">
        {/* AVATAR / CAMERA HOLE */}
        <div className={`relative w-48 h-48 md:w-64 md:h-64 rounded-full overflow-hidden border-4 ${isSpeaking ? 'border-pink-500 shadow-[0_0_50px_#ec489980]' : 'border-green-500/30'} transition-all duration-300 mb-6 mt-2 justify-center flex items-center`}>
          {/* STATUS OVERLAYS */}
          <div className="absolute top-4 left-0 right-0 flex justify-center z-20">
            {isScreenSharing ? (
              <div className="flex items-center gap-1 bg-blue-500/80 backdrop-blur-sm px-2 py-0.5 rounded-full border border-blue-300/30">
                <Monitor className="w-2.5 h-2.5 text-white" />
                <span className="text-[8px] text-white font-bold uppercase tracking-tight">Syncing Laptop</span>
              </div>
            ) : hasVideo && (
              <div className="flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-full border border-green-500/30">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[8px] text-green-500 font-bold uppercase tracking-tight">AI Vision Active</span>
              </div>
            )}
          </div>
          
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted 
            className={`w-full h-full object-cover ${isScreenSharing ? 'hidden' : 'block'}`}
            style={{ transform: 'scaleX(-1)' }} // Mirror video
          />
          <video 
            ref={screenRef} 
            autoPlay 
            playsInline 
            muted 
            className={`w-full h-full object-contain bg-slate-900 ${isScreenSharing ? 'block' : 'hidden'}`}
          />
          {!hasVideo && (
            <div className="absolute inset-0 flex items-center justify-center bg-black">
              <Camera className="w-12 h-12 animate-pulse text-[#00FF00]/50" />
            </div>
          )}
        </div>

        {/* CHAT DISPLAY */}
        <div className="text-center w-full max-w-md">
          <motion.div 
             key={reply}
             initial={{ opacity: 0, y: 10 }}
             animate={{ opacity: 1, y: 0 }}
             className="text-xl md:text-2xl font-sans font-medium text-white leading-relaxed tracking-tight"
          >
            {reply}
          </motion.div>

          <div className="h-16 mt-6">
            {transcript && (
              <p className="text-pink-400 text-base opacity-90 font-sans italic border-l-2 border-pink-500 pl-3 text-left bg-black/50 p-2 rounded shadow-lg backdrop-blur">
                "{transcript}"
              </p>
            )}
          </div>
        </div>
      </main>

      {/* FOOTER & BUTTON */}
      <footer className="p-4 pb-8 flex flex-col items-center gap-4 z-10 bg-gradient-to-t from-black to-transparent w-full">
        <div className="flex gap-2 w-full max-w-sm">
           <button 
             onClick={toggleListen}
             className={`flex-1 py-4 rounded-xl flex justify-center items-center font-bold text-sm font-sans tracking-wide transition-all shadow-xl ${
               isEavesdropping 
                 ? 'bg-pink-600 text-white shadow-[0_0_30px_#db277780] animate-pulse border border-pink-400' 
                 : 'bg-black border-2 border-[#00FF00] text-[#00FF00]'
             }`}
           >
             {isEavesdropping ? 'ĐANG NGHE LÉN...' : 'BẬT NGHE LÉN'}
           </button>
           
           <button 
             onClick={toggleScreenShare}
             className={`px-6 py-4 rounded-xl flex justify-center items-center font-bold text-sm transition-all shadow-xl ${
               isScreenSharing 
                 ? 'bg-blue-600 text-white shadow-[0_0_30px_#2563eb80]' 
                 : 'bg-black border-2 border-[#00FF00] text-[#00FF00]'
             }`}
             title="Chia sẻ màn hình Laptop"
           >
             {isScreenSharing ? <Monitor className="w-6 h-6" /> : <Laptop className="w-6 h-6" />}
           </button>
        </div>

        <div className="w-full max-w-sm bg-black/80 p-2 rounded border border-pink-500/20 text-[10px] text-left text-pink-500/70 h-[64px] overflow-hidden">
          {systemLogs.map((log, i) => (
             <div key={i} className="truncate">{log}</div>
          ))}
        </div>
      </footer>
    </div>
  );
}
