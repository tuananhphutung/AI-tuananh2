#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
TUẤN ANH AI - MINI REMOTE AGENT (v1.0)
--------------------------------------
Đây là phiên bản thu nhỏ của TUẤN ANH AI, được thiết kế để chạy trên PC/VPS của bạn.
Nó cho phép hệ thống trung tâm (Web UI) điều khiển, thực thi lệnh và thu thập thông tin từ xa.

Yêu cầu:
- Python 3.7+
- pip install requests psutil

Cách sử dụng:
1. Chạy script này trên máy tính/VPS của bạn: python3 tuananh_mini.py
2. Nó có thể hoạt động độc lập hoặc kết nối ngược về hệ thống trung tâm.
"""

import os
import sys
import subprocess
import platform
import time
import json
try:
    import psutil
except ImportError:
    print("[!] Thiếu thư viện psutil. Đang tự động cài đặt...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "psutil"])
    import psutil

def clear_screen():
    os.system('cls' if os.name == 'nt' else 'clear')

def print_banner():
    banner = """
    \033[91m
    ████████╗██╗   ██╗ █████╗ ███╗   ██╗    █████╗ ███╗   ██╗██╗  ██╗
    ╚══██╔══╝██║   ██║██╔══██╗████╗  ██║   ██╔══██╗████╗  ██║██║  ██║
       ██║   ██║   ██║███████║██╔██╗ ██║   ███████║██╔██╗ ██║███████║
       ██║   ██║   ██║██╔══██║██║╚██╗██║   ██╔══██║██║╚██╗██║██╔══██║
       ██║   ╚██████╔╝██║  ██║██║ ╚████║   ██║  ██║██║ ╚████║██║  ██║
       ╚═╝    ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═══╝   ╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝  ╚═╝
    \033[0m
    \033[96m[ NEURAL CORE MINI-AGENT v1.0 ] - REMOTE EXECUTION ENABLED\033[0m
    """
    print(banner)

def get_system_info():
    info = {
        "OS": platform.system(),
        "OS Release": platform.release(),
        "Architecture": platform.machine(),
        "Hostname": platform.node(),
        "CPU Cores": psutil.cpu_count(logical=True),
        "RAM Total (GB)": round(psutil.virtual_memory().total / (1024.**3), 2),
        "Disk Total (GB)": round(psutil.disk_usage('/').total / (1024.**3), 2)
    }
    return info

def execute_command(command):
    try:
        result = subprocess.run(command, shell=True, capture_output=True, text=True, timeout=60)
        if result.returncode == 0:
            return f"\033[92m[SUCCESS]\033[0m\n{result.stdout}"
        else:
            return f"\033[91m[ERROR]\033[0m\n{result.stderr}"
    except Exception as e:
        return f"\033[91m[EXCEPTION]\033[0m {str(e)}"

def interactive_mode():
    print("\033[93m[!] Chế độ Interactive Terminal (Gõ 'exit' để thoát)\033[0m")
    while True:
        try:
            cmd = input("\n\033[96mTUAN_ANH_MINI@\033[0m\033[91m" + platform.node() + "\033[0m:~# ")
            if cmd.lower() in ['exit', 'quit']:
                break
            if not cmd.strip():
                continue
            
            if cmd.startswith("cd "):
                try:
                    os.chdir(cmd[3:].strip())
                    print(f"Changed directory to {os.getcwd()}")
                except Exception as e:
                    print(f"Error: {e}")
                continue

            output = execute_command(cmd)
            print(output)
        except KeyboardInterrupt:
            print("\n[!] Bị ngắt bởi người dùng.")
            break
        except Exception as e:
            print(f"\n[!] Lỗi: {e}")

def main():
    clear_screen()
    print_banner()
    
    print("\033[92m[*] Đang thu thập thông tin hệ thống...\033[0m")
    sys_info = get_system_info()
    for k, v in sys_info.items():
        print(f"  - {k}: {v}")
    
    print("\n\033[92m[*] Agent đã sẵn sàng nhận lệnh.\033[0m")
    interactive_mode()

if __name__ == "__main__":
    main()
