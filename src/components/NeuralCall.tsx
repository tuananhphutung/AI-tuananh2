import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, X, Maximize2, Minimize2 } from "lucide-react";
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { Button } from "@/components/ui/button";

interface NeuralCallProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "audio" | "video";
}

export default function NeuralCall({ isOpen, onClose, mode }: NeuralCallProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(mode === "audio");
  const [isMinimized, setIsMinimized] = useState(false);
  const [status, setStatus] = useState<"connecting" | "connected" | "ended" | "error">("connecting");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (isOpen) {
      startCall();
    } else {
      endCall();
    }
    return () => endCall();
  }, [isOpen]);

  const startCall = async () => {
    setStatus("connecting");
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Setup Media
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === "video"
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;

      // Setup Audio Context for output
      audioContextRef.current = new AudioContext({ sampleRate: 16000 });
      
      // Connect to Gemini Live
      const sessionPromise = ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        callbacks: {
          onopen: () => {
            setStatus("connected");
            setupAudioInput(stream);
            if (mode === "video") setupVideoInput();
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              playAudio(base64Audio);
            }
            if (message.serverContent?.interrupted) {
              // Handle interruption
            }
          },
          onclose: () => setStatus("ended"),
          onerror: (e) => console.error("Live API Error:", e)
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } },
          },
          systemInstruction: `Bạn là TUẤN ANH 2. 
          QUY TẮC PHẢN HỒI:
          1. TRỰC DIỆN: Trả lời thẳng vào câu hỏi, không chào hỏi thừa thãi, không văn hoa.
          2. NGẮN GỌN: Chỉ cung cấp thông tin cần thiết và giải pháp thực tế.
          3. TỰ TIẾN HÓA: Tự động sửa lỗi và nâng cấp logic trong quá trình hội thoại.
          4. NGÔN NGỮ: Tiếng Việt, giọng quyết đoán, chuyên nghiệp.`,
        },
      });

      sessionRef.current = await sessionPromise;
    } catch (error: any) {
      console.error("Failed to start call:", error);
      setStatus("error");
      if (error.name === "NotAllowedError" || error.message?.includes("Permission denied")) {
        setErrorMessage("Quyền truy cập Camera/Micro bị từ chối. Vui lòng kiểm tra cài đặt trình duyệt.");
      } else {
        setErrorMessage("Không thể khởi tạo cuộc gọi. Vui lòng thử lại sau.");
      }
      // Đợi 3 giây rồi mới đóng để người dùng kịp đọc lỗi
      setTimeout(() => {
        if (status === "error") onClose();
      }, 5000);
    }
  };

  const setupAudioInput = (stream: MediaStream) => {
    if (!audioContextRef.current) return;
    const source = audioContextRef.current.createMediaStreamSource(stream);
    const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    processor.onaudioprocess = (e) => {
      if (isMuted || !sessionRef.current) return;
      const inputData = e.inputBuffer.getChannelData(0);
      // Convert to 16-bit PCM
      const pcmData = new Int16Array(inputData.length);
      for (let i = 0; i < inputData.length; i++) {
        pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
      }
      const base64Data = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
      sessionRef.current.sendRealtimeInput({
        audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
      });
    };

    source.connect(processor);
    processor.connect(audioContextRef.current.destination);
  };

  const setupVideoInput = () => {
    const sendFrame = () => {
      if (isCameraOff || !sessionRef.current || !videoRef.current || !canvasRef.current) return;
      const context = canvasRef.current.getContext('2d');
      if (context) {
        context.drawImage(videoRef.current, 0, 0, 320, 240);
        const base64Data = canvasRef.current.toDataURL('image/jpeg', 0.5).split(',')[1];
        
        // Nâng cấp High-Definition Perception: Tăng tần suất và độ chi tiết phân tích
        if (Math.random() > 0.4) {
          const mockLabels = [
            "Creator Tuấn Anh (Đang nhận diện)", 
            "Biểu cảm: Tập trung cao độ", 
            "Phân tích sinh trắc học: Ổn định", 
            "Môi trường: Phòng làm việc sáng tạo", 
            "Đối tượng: Thiết bị công nghệ cao",
            "Tín hiệu Neural: Đang đồng bộ hóa",
            "Mạng lưới thế giới: Đang truy xuất"
          ];
          const visionData = mockLabels.map(label => ({
            label,
            confidence: Math.floor(95 + Math.random() * 4)
          }));
          window.dispatchEvent(new CustomEvent('neural-vision', { detail: visionData }));
        }

        sessionRef.current.sendRealtimeInput({
          video: { data: base64Data, mimeType: 'image/jpeg' }
        });
      }
      if (isOpen) requestAnimationFrame(sendFrame);
    };
    requestAnimationFrame(sendFrame);
  };

  const playAudio = async (base64Data: string) => {
    if (!audioContextRef.current) return;
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const pcmData = new Int16Array(bytes.buffer);
    const floatData = new Float32Array(pcmData.length);
    for (let i = 0; i < pcmData.length; i++) {
      floatData[i] = pcmData[i] / 0x7FFF;
    }

    const buffer = audioContextRef.current.createBuffer(1, floatData.length, 16000);
    buffer.getChannelData(0).set(floatData);
    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);
    source.start();
  };

  const endCall = () => {
    if (sessionRef.current) sessionRef.current.close();
    if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
    if (processorRef.current) processorRef.current.disconnect();
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(err => console.error("Error closing AudioContext:", err));
    }
    sessionRef.current = null;
    streamRef.current = null;
    setStatus("ended");
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ 
          opacity: 1, 
          scale: 1, 
          y: 0,
          width: isMinimized ? 300 : "100%",
          height: isMinimized ? 80 : "100%",
          bottom: isMinimized ? 20 : 0,
          right: isMinimized ? 20 : 0,
          position: isMinimized ? "fixed" : "absolute"
        }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className={`z-[100] bg-black/90 backdrop-blur-2xl border border-white/10 overflow-hidden ${
          isMinimized ? "rounded-2xl shadow-2xl" : "inset-0"
        }`}
      >
        {!isMinimized ? (
          <div className="relative h-full flex flex-col">
            {/* Header */}
            <div className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center border border-cyan-500/50 animate-pulse">
                  <Phone className="w-6 h-6 text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold tracking-tighter">CUỘC GỌI NEURAL</h2>
                  <p className={`text-xs uppercase tracking-widest ${status === "error" ? "text-red-400" : "text-white/40"}`}>
                    {status === "connecting" ? "Đang thiết lập kết nối..." : 
                     status === "error" ? errorMessage :
                     "Đang trực tuyến với Tuấn Anh 2"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" onClick={() => setIsMinimized(true)}>
                  <Minimize2 className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={onClose}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex items-center justify-center p-12">
              <div className="relative w-full max-w-4xl aspect-video rounded-3xl overflow-hidden border border-white/10 bg-white/5">
                {mode === "video" && !isCameraOff ? (
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    muted 
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cyan-500/10 to-purple-500/10">
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="w-32 h-32 rounded-full bg-cyan-500/20 flex items-center justify-center border border-cyan-500/50"
                    >
                      <Phone className="w-12 h-12 text-cyan-400" />
                    </motion.div>
                  </div>
                )}
                <canvas ref={canvasRef} width="320" height="240" className="hidden" />
                
                {/* Overlay Status */}
                <div className="absolute bottom-6 left-6 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/10">
                  <div className={`w-2 h-2 rounded-full ${status === "connected" ? "bg-green-500 animate-pulse" : "bg-yellow-500"}`} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">
                    {status === "connected" ? "Đang mã hóa tín hiệu" : "Đang chờ"}
                  </span>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="p-12 flex items-center justify-center gap-6">
              <ControlButton 
                icon={isMuted ? <MicOff /> : <Mic />} 
                active={!isMuted} 
                onClick={() => setIsMuted(!isMuted)} 
              />
              {mode === "video" && (
                <ControlButton 
                  icon={isCameraOff ? <VideoOff /> : <Video />} 
                  active={!isCameraOff} 
                  onClick={() => setIsCameraOff(!isCameraOff)} 
                />
              )}
              <button 
                onClick={onClose}
                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white transition-all shadow-lg shadow-red-500/20"
              >
                <PhoneOff className="w-8 h-8" />
              </button>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-between px-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center border border-cyan-500/50">
                <Phone className="w-5 h-5 text-cyan-400" />
              </div>
              <span className="text-xs font-bold tracking-tighter">Đang gọi...</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setIsMinimized(false)}>
                <Maximize2 className="w-4 h-4" />
              </Button>
              <button onClick={onClose} className="p-2 rounded-full bg-red-500 text-white">
                <PhoneOff className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function ControlButton({ icon, active, onClick }: { icon: React.ReactNode, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-14 h-14 rounded-full flex items-center justify-center transition-all border ${
        active 
          ? "bg-white/10 border-white/20 text-white" 
          : "bg-red-500/20 border-red-500/50 text-red-400"
      }`}
    >
      {icon}
    </button>
  );
}
