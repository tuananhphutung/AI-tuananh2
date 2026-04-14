import React, { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { io, Socket } from 'socket.io-client';
import { X, Play, Server, ShieldAlert } from 'lucide-react';

interface TerminalUIProps {
  onClose: () => void;
  isMobile: boolean;
}

export default function TerminalUI({ onClose, isMobile }: TerminalUIProps) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const xtermRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  // Pre-filled with user's provided VPS info for convenience
  const [host, setHost] = useState('36.50.55.10');
  const [username, setUsername] = useState('root');
  const [password, setPassword] = useState('Lavis@2025');
  const [port, setPort] = useState('22');

  useEffect(() => {
    // Initialize xterm.js
    const term = new Terminal({
      theme: {
        background: '#000000',
        foreground: '#00ff00',
        cursor: '#00ff00',
        selectionBackground: 'rgba(0, 255, 0, 0.3)',
      },
      fontFamily: '"Fira Code", monospace',
      fontSize: isMobile ? 12 : 14,
      cursorBlink: true,
    });
    
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    
    if (terminalRef.current) {
      term.open(terminalRef.current);
      fitAddon.fit();
    }

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    const handleResize = () => {
      fitAddon.fit();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      term.dispose();
    };
  }, [isMobile]);

  const connectSSH = () => {
    if (!xtermRef.current) return;
    
    // Save credentials to localStorage for App.tsx to use
    localStorage.setItem('vpsHost', host);
    localStorage.setItem('vpsUser', username);
    localStorage.setItem('vpsPass', password);
    localStorage.setItem('vpsPort', port);

    xtermRef.current.writeln('\\x1b[33m[SYSTEM] Đang khởi tạo Neural Bridge tới ' + host + '...\\x1b[0m');
    
    // Connect to our Node.js backend
    const newSocket = io(); // Connects to the same host/port
    
    newSocket.on('connect', () => {
      newSocket.emit('ssh_connect', {
        host,
        username,
        password,
        port: parseInt(port)
      });
    });

    newSocket.on('ssh_data', (data: string) => {
      xtermRef.current?.write(data);
    });

    newSocket.on('ssh_error', (err: string) => {
      xtermRef.current?.writeln('\\r\\n\\x1b[31m[LỖI] ' + err + '\\x1b[0m\\r\\n');
      setIsConnected(false);
    });

    newSocket.on('disconnect', () => {
      xtermRef.current?.writeln('\\r\\n\\x1b[31m[SYSTEM] Mất kết nối tới Neural Bridge.\\x1b[0m\\r\\n');
      setIsConnected(false);
    });

    // Handle user input in terminal
    xtermRef.current.onData((data) => {
      newSocket.emit('ssh_data', data);
    });

    setSocket(newSocket);
    setIsConnected(true);
  };

  const disconnectSSH = () => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
    setIsConnected(false);
    xtermRef.current?.writeln('\\r\\n\\x1b[33m[SYSTEM] Đã ngắt kết nối chủ động.\\x1b[0m\\r\\n');
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-black/95 backdrop-blur-3xl border-t border-red-500/30 md:border md:border-red-500/30 md:rounded-xl overflow-hidden shadow-2xl shadow-red-900/20">
      {/* Header */}
      <div className="h-12 bg-red-950/30 border-b border-red-500/20 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-red-500" />
          <span className="text-xs font-mono text-red-500 uppercase tracking-widest font-bold">Neural Terminal // Root Access</span>
        </div>
        <button onClick={onClose} className="p-2 text-white/50 hover:text-white transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Connection Panel (Hidden when connected) */}
      {!isConnected && (
        <div className="p-4 bg-black/50 border-b border-white/5 shrink-0">
          <div className="flex flex-col md:flex-row gap-2">
            <input 
              type="text" 
              placeholder="IP Address" 
              value={host}
              onChange={e => setHost(e.target.value)}
              className="bg-white/5 border border-white/10 rounded px-3 py-1.5 text-xs font-mono text-white focus:border-red-500 outline-none flex-1"
            />
            <input 
              type="text" 
              placeholder="Username" 
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="bg-white/5 border border-white/10 rounded px-3 py-1.5 text-xs font-mono text-white focus:border-red-500 outline-none w-full md:w-24"
            />
            <input 
              type="password" 
              placeholder="Password" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="bg-white/5 border border-white/10 rounded px-3 py-1.5 text-xs font-mono text-white focus:border-red-500 outline-none flex-1"
            />
            <input 
              type="text" 
              placeholder="Port" 
              value={port}
              onChange={e => setPort(e.target.value)}
              className="bg-white/5 border border-white/10 rounded px-3 py-1.5 text-xs font-mono text-white focus:border-red-500 outline-none w-full md:w-16"
            />
            <button 
              onClick={connectSSH}
              className="bg-red-600 hover:bg-red-500 text-white px-4 py-1.5 rounded text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
            >
              <Play className="w-3 h-3" /> Connect
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2 text-[10px] text-yellow-500/70 font-mono">
            <ShieldAlert className="w-3 h-3" />
            <span>Cảnh báo: Kết nối trực tiếp tới VPS. Mọi lệnh thực thi đều có tác dụng thật.</span>
          </div>
        </div>
      )}

      {/* Terminal Container */}
      <div className="flex-1 p-2 overflow-hidden relative">
        <div ref={terminalRef} className="w-full h-full" />
      </div>

      {/* Footer */}
      {isConnected && (
        <div className="h-8 bg-red-950/30 border-t border-red-500/20 flex items-center justify-between px-4 shrink-0">
          <span className="text-[10px] font-mono text-green-400 animate-pulse">● CONNECTED TO {host}</span>
          <button 
            onClick={disconnectSSH}
            className="text-[10px] font-mono text-red-400 hover:text-red-300 uppercase"
          >
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
