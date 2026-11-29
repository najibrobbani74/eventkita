# Panduan Menjalankan EC2 untuk Tugas 11 Nomor 3

Dokumen ini berisi langkah yang **harus dijalankan pada akun AWS masing-masing**
karena pembuatan EC2 memerlukan login, voucher, dan verifikasi pembayaran yang
hanya bisa dilakukan pemilik akun. Setelah langkah di bawah selesai, kirim
screenshot yang diminta agar bisa dimasukkan ke laporan Tugas 11.

> **Jangan pernah mengirim access key, password, atau file `.pem` ke siapa pun.**
> Screenshot cukup. Jika ada bagian yang macet, kirim pesan error-nya, bukan
> kredensialnya.

---

## 0. Yang perlu disiapkan

1. Akun AWS aktif (akun pribadi, akun kampus, atau AWS Academy/Vocareum).
2. Voucher/credit yang sudah di-redeem (jika dari kampus).
   - Akun biasa: **Billing and Cost Management → Credits**.
   - AWS Academy: masuk ke Vocareum, klik **Start Lab** sampai titik di samping
     tulisan **AWS** berwarna hijau, lalu klik **AWS** untuk membuka console.
     Lab Academy biasanya memakai region **us-east-1** dan dibatasi 4 jam per sesi.
3. Terminal SSH:
   - Linux/macOS: Terminal bawaan.
   - Windows 10/11: PowerShell (OpenSSH sudah tersedia) atau Git Bash.
4. File `infra/sysinfo.sh` dari folder tugas ini.

**Pilih satu region dan jangan berpindah-pindah.** Untuk akun Indonesia,
region terdekat adalah **Asia Pacific (Singapore) `ap-southeast-1`**. Kalau
memakai AWS Academy, gunakan **US East (N. Virginia) `us-east-1`** sesuai lab.
Region memengaruhi harga dan ketersediaan tipe instance.

---

## 1. Membuat instance EC2

Buka <https://console.aws.amazon.com/ec2> lalu ikuti langkah berikut.

1. Pastikan nama region di kanan atas sesuai pilihan (mis. *Singapore*).
2. Klik **Launch instance**.
3. **Name and tags**
   - Name: `eventkita-iaas`
   - Tag tambahan (opsional): `Project = Tugas11`, `Owner = <nama>`
4. **Application and OS Images (Amazon Machine Image)**
   - Pilih **Ubuntu Server 24.04 LTS (HVM), SSD Volume Type** — 64-bit (x86).
   - Jika 24.04 tidak tersedia, **Ubuntu Server 22.04 LTS** juga boleh.
   - Jangan pilih Windows (biayanya lebih besar dan tidak diperlukan).
5. **Instance type**
   - Pilih **t3.micro** (2 vCPU burstable, RAM 1 GiB).
   - Jika t3.micro tidak tersedia di region tersebut, pilih **t2.micro**.
   - Keduanya masuk free tier 750 jam/bulan untuk akun baru (12 bulan pertama),
     dengan syarat region dan akun memenuhi ketentuan AWS.
6. **Key pair (login)**
   - Klik **Create new key pair**.
   - Name: `eventkita-key`
   - Key pair type: **RSA**
   - Private key file format: **.pem**
   - Klik **Create key pair**. File `.pem` otomatis terunduh — **simpan, jangan
     di-upload ke GitHub**.
7. **Network settings**
   - Klik **Edit**.
   - VPC: biarkan default.
   - Subnet: biarkan default (catat Availability Zone-nya, mis. `ap-southeast-1a`).
   - Auto-assign public IP: **Enable**.
   - Firewall: **Create security group**
     - Name: `eventkita-sg`
     - Description: `SSH untuk tugas komputasi awan`
     - Inbound rule 1: **SSH**, source **My IP** (jangan `0.0.0.0/0`).
     - Inbound rule 2 (opsional, hanya jika ingin memasang Nginx):
       **HTTP**, source **Anywhere (0.0.0.0/0)**.
     - Tidak perlu membuka port 5000 ke publik untuk tugas ini.
8. **Configure storage**
   - **8 GiB**, type **gp3**.
   - Alasan: sistem Ubuntu memakai sekitar 2–3 GiB, sisa ruang cukup untuk
     package, log, dan file laporan. 8 GiB lebih hemat daripada 30 GiB default.
9. **Advanced details**
   - Detailed CloudWatch monitoring: **off** (berbayar dan tidak diperlukan).
   - Termination protection: **off** (supaya instance bisa di-terminate).
   - Biarkan opsi lain default.
10. Klik **Launch instance**, lalu **View all instances**.
11. Tunggu sampai **Instance state = Running** dan **Status check = 2/2 passed**.
12. Catat data berikut untuk laporan:
    - Instance ID (mis. `i-0abc123...`)
    - Instance type (`t3.micro`)
    - AMI (Ubuntu 24.04 LTS)
    - Availability Zone (`ap-southeast-1a`)
    - Public IPv4 address
    - Storage (`8 GiB gp3`)
    - Security group (`eventkita-sg`)

---

## 2. Masuk ke server lewat SSH

Buka terminal di folder tempat file `.pem` disimpan.

```bash
chmod 400 eventkita-key.pem
ssh -i eventkita-key.pem ubuntu@<PUBLIC_IP>
```

Contoh:

```bash
ssh -i eventkita-key.pem ubuntu@54.251.123.45
```

Jika muncul pertanyaan `Are you sure you want to continue connecting?`,
ketik `yes` lalu Enter.

Setelah masuk, cek identitas server:

```bash
whoami
lsb_release -a
nproc
free -h
df -h /
```

Screenshot terminal ini (lihat daftar screenshot di bagian 5).

---

## 3. Mengunggah dan menjalankan script bash

Dari komputer lokal (bukan dari dalam server), jalankan:

```bash
scp -i eventkita-key.pem infra/sysinfo.sh ubuntu@<PUBLIC_IP>:/home/ubuntu/
```

Lalu kembali ke sesi SSH:

```bash
chmod +x sysinfo.sh
./sysinfo.sh
```

Script akan menampilkan informasi OS, CPU, RAM, disk, jaringan, proses, dan
status layanan, sekaligus menyimpannya ke:

```bash
ls -l ~/laporan-server-*.txt
cat ~/laporan-server-*.txt
```

**Screenshot output script** (bagian atas dan bagian ringkasan).

Penjelasan singkat script ada di laporan; intinya script hanya membaca data
sistem (`/proc`, `free`, `df`, `ip`, `ps`, `systemctl`) dan tidak mengubah
konfigurasi apa pun.

---

## 4. (Opsional) Memasang halaman web sederhana

Kalau ingin menunjukkan server benar-benar melayani HTTP:

```bash
sudo apt update
sudo apt install -y nginx
sudo systemctl status nginx --no-pager
```

Buka `http://<PUBLIC_IP>` di browser. Screenshot halaman **Welcome to nginx**
beserta URL di address bar. Ini nilai tambah, bukan syarat wajib.

---

## 5. Daftar screenshot yang perlu dikirim

| No | Screenshot | Bagian yang harus terlihat |
|---|---|---|
| 1 | Halaman **Instances** di console EC2 | Nama instance, Instance ID, type `t3.micro`, state `Running`, Public IPv4, AZ |
| 2 | Tab **Details** instance (scroll ke bawah) | AMI Ubuntu, storage 8 GiB gp3, security group |
| 3 | Terminal SSH | `whoami`, `lsb_release -a`, `nproc`, `free -h`, `df -h /` |
| 4 | Output `./sysinfo.sh` | Bagian 1–5 dan ringkasan |
| 5 | `ls -l ~/laporan-server-*.txt` | Bukti file laporan tersimpan |
| 6 | (Opsional) browser `http://<IP>` | Halaman Nginx + URL |
| 7 | Setelah terminate | Instance state `Terminated`, daftar volume kosong |

Simpan screenshot dengan nama rapi, misalnya `ec2-01-console.png`,
`ec2-02-ssh.png`, dst.

---

## 6. Data untuk analisis biaya

Isi tabel ini setelah instance dibuat (lihat **Billing → Cost Explorer** atau
halaman harga AWS):

| Item | Nilai |
|---|---|
| Region | `ap-southeast-1` / `us-east-1` |
| Instance type | `t3.micro` |
| vCPU / RAM | 2 vCPU / 1 GiB |
| Storage | 8 GiB gp3 |
| OS | Ubuntu Server 24.04 LTS |
| Lama instance menyala | ..... jam |
| Status free tier | ya / tidak |
| Estimasi biaya | ..... |

Perkiraan kasar (harga on-demand per November 2026, dapat berubah — cek
halaman resmi AWS):

- `t3.micro` Linux di Singapore: sekitar **USD 0,0132/jam** (USD 9,64/bulan
  jika menyala terus).
- EBS gp3: **USD 0,096/GB-bulan**, sehingga 8 GiB ≈ **USD 0,768/bulan**
  (dihitung prorata per jam).
- Jika instance menyala 3 jam:
  - compute = 3 × 0,0132 = **USD 0,0396**
  - EBS = 0,768 × 3/720 = **USD 0,0032**
  - total ≈ **USD 0,043** (sekitar Rp750 dengan kurs Rp17.500/USD).
- Jika menyala 24 jam: 0,3168 + 0,0256 ≈ **USD 0,34** (sekitar Rp6.000).
- Jika menyala sebulan penuh (730 jam): ≈ **USD 10,40** (sekitar Rp182.000).
- Jika memakai free tier (750 jam `t3.micro`/`t2.micro` + 30 GiB EBS untuk akun
  baru) atau voucher, biaya yang ditagihkan bisa **USD 0**.
- Data transfer keluar hampir nol karena hanya SSH dan halaman uji.

Tulis angka yang benar-benar muncul di akun kalian, jangan hanya menyalin
perkiraan di atas.

---

## 7. WAJIB: terminate dan bersihkan resource

Setelah screenshot lengkap:

1. **EC2 → Instances** → pilih `eventkita-iaas`.
2. **Instance state → Terminate instance** → **Terminate**.
   - Jangan hanya **Stop**. Instance yang di-stop masih menyimpan EBS dan tetap
     ditagih untuk storage.
3. Tunggu state berubah menjadi **Terminated**.
4. **EC2 → Volumes**: pastikan tidak ada volume `in-use`/`available` yang
   tertinggal. Volume dari instance yang di-terminate seharusnya otomatis
   terhapus (delete on termination = yes).
5. **EC2 → Elastic IPs**: jika pernah mengalokasikan Elastic IP, klik
   **Release Elastic IP address**. Elastic IP yang tidak dipakai tetap ditagih.
6. **EC2 → Security groups**: setelah instance terminated, hapus
   `eventkita-sg` jika tidak dipakai resource lain.
7. **EC2 → Key pairs**: opsional, hapus `eventkita-key`.
8. Buka **Billing → Cost Explorer** atau **Budgets**, pastikan tidak ada biaya
   berjalan.
9. Screenshot halaman instance yang sudah **Terminated** dan halaman **Volumes**
   yang kosong untuk menjawab soal nomor 6.

---

## 8. Kalau memakai AWS Academy / Vocareum

- Klik **Start Lab** terlebih dahulu; tunggu indikator **AWS** hijau.
- Gunakan region **us-east-1** (biasanya sudah ditentukan lab).
- Di Learner Lab, tombol terminate tetap sama, tetapi sesi lab otomatis berakhir
  setelah 4 jam. Tetap terminate manual setelah selesai.
- Beberapa fitur (Elastic IP, beberapa tipe instance) mungkin dibatasi. Kalau
  `t3.micro` tidak tersedia, gunakan `t2.micro`.
- Saldo lab bukan tagihan kartu pribadi, tetapi tetap disiplin menghapus resource.

---

## 9. Kalau tidak punya akses AWS sama sekali

Nomor 3 memang membutuhkan akun AWS. Alternatif yang masih dapat diterima
secara akademik:

1. Minta salah satu anggota kelompok membuka akun AWS free tier dan jalankan
   langkah di atas (cukup satu orang).
2. Gunakan AWS Academy yang disediakan kampus.
3. Jika benar-benar tidak ada akses, tulis di laporan bahwa eksekusi EC2 tidak
   dapat dilakukan dan lampirkan **rencana** langkahnya. Namun nilai maksimal
   biasanya baru diberikan jika ada bukti instance dan screenshot terminate.

---

## 10. Kirim balik ke saya

Kirim:

1. Enam sampai tujuh screenshot di bagian 5.
2. Region, instance type, AMI, AZ, dan lama instance menyala.
3. Angka biaya yang terlihat di Cost Explorer (jika ada).
4. Catatan kendala (mis. t3.micro tidak tersedia, voucher habis).

Setelah itu bagian “Hasil dan Analisis EC2” pada laporan Tugas 11 bisa
dilengkapi, termasuk bukti terminate untuk nomor 6.
