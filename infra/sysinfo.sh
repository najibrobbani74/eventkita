#!/usr/bin/env bash
# =========================================================
# sysinfo.sh — laporan kondisi server Linux (AWS EC2)
# Tugas 11 Komputasi Awan dan Terdistribusi
#
# Cara pakai:
#   chmod +x sysinfo.sh
#   ./sysinfo.sh
#
# Script ini hanya membaca informasi sistem (read-only),
# lalu menyimpan hasilnya ke file teks di folder home.
# =========================================================

set -u

TANGGAL=$(date '+%Y-%m-%d %H:%M:%S %Z')
FILE_LAPORAN="$HOME/laporan-server-$(date '+%Y%m%d-%H%M%S').txt"

# Semua output ditampilkan ke layar sekaligus disimpan ke file.
exec > >(tee "$FILE_LAPORAN") 2>&1

echo "=========================================================="
echo "        LAPORAN KONDISI SERVER — EVENTKITA (EC2)          "
echo "=========================================================="
echo "Waktu pengambilan : $TANGGAL"
echo "Dijalankan oleh   : $(whoami)@$(hostname)"
echo

echo "----------------------------------------------------------"
echo "1. INFORMASI SISTEM OPERASI"
echo "----------------------------------------------------------"
if command -v lsb_release >/dev/null 2>&1; then
  echo "Distribusi        : $(lsb_release -ds 2>/dev/null)"
else
  echo "Distribusi        : $(grep PRETTY_NAME /etc/os-release | cut -d= -f2 | tr -d '\"')"
fi
echo "Kernel            : $(uname -r)"
echo "Arsitektur        : $(uname -m)"
echo "Hostname          : $(hostname)"
echo "Uptime            : $(uptime -p 2>/dev/null || uptime)"
echo "Zona waktu        : $(timedatectl show -p Timezone --value 2>/dev/null || cat /etc/timezone 2>/dev/null)"
echo

echo "----------------------------------------------------------"
echo "2. PENGGUNAAN CPU"
echo "----------------------------------------------------------"
echo "Model CPU         : $(grep -m1 'model name' /proc/cpuinfo | cut -d: -f2 | xargs)"
echo "Jumlah vCPU       : $(nproc)"
echo "Load average      : $(cat /proc/loadavg | cut -d' ' -f1-3)"
echo

echo "----------------------------------------------------------"
echo "3. PENGGUNAAN MEMORI"
echo "----------------------------------------------------------"
free -h
echo
echo "Swap:"
swapon --show 2>/dev/null || echo "  (tidak ada swap aktif)"
echo

echo "----------------------------------------------------------"
echo "4. PENGGUNAAN PENYIMPANAN"
echo "----------------------------------------------------------"
df -h /
echo
echo "Tipe filesystem root:"
findmnt -n -o FSTYPE,SOURCE / 2>/dev/null || echo "  (tidak dapat dibaca)"
echo

echo "----------------------------------------------------------"
echo "5. JARINGAN"
echo "----------------------------------------------------------"
echo "IP privat         : $(hostname -I | awk '{print $1}')"
PUBLIC_IP=$(curl -s --max-time 3 https://checkip.amazonaws.com 2>/dev/null)
echo "IP publik         : ${PUBLIC_IP:-tidak tersedia}"
echo "Default gateway   : $(ip route | awk '/default/ {print $3; exit}')"
echo "Interface aktif   :"
ip -brief addr show | grep -v '^lo' | sed 's/^/  /'
echo

echo "----------------------------------------------------------"
echo "6. 5 PROSES DENGAN PENGGUNAAN CPU TERTINGGI"
echo "----------------------------------------------------------"
ps -eo pid,user,%cpu,%mem,comm --sort=-%cpu | head -n 6
echo

echo "----------------------------------------------------------"
echo "7. 5 PROSES DENGAN PENGGUNAAN MEMORI TERTINGGI"
echo "----------------------------------------------------------"
ps -eo pid,user,%cpu,%mem,comm --sort=-%mem | head -n 6
echo

echo "----------------------------------------------------------"
echo "8. STATUS LAYANAN"
echo "----------------------------------------------------------"
for layanan in ssh nginx cron; do
  if systemctl list-unit-files 2>/dev/null | grep -q "^${layanan}.service"; then
    STATUS=$(systemctl is-active "$layanan" 2>/dev/null)
    echo "  ${layanan}: ${STATUS}"
  fi
done
echo

echo "----------------------------------------------------------"
echo "9. RINGKASAN"
echo "----------------------------------------------------------"
RAM_TOTAL=$(free -m | awk '/^Mem:/ {print $2}')
RAM_PAKAI=$(free -m | awk '/^Mem:/ {print $3}')
DISK_PAKAI=$(df -P / | awk 'NR==2 {print $5}')
echo "  RAM terpakai      : ${RAM_PAKAI} MB dari ${RAM_TOTAL} MB"
echo "  Disk root terpakai: ${DISK_PAKAI}"
echo "  Status umum       : server aktif dan dapat diakses"
echo
echo "Laporan disimpan di: $FILE_LAPORAN"
echo "=========================================================="
