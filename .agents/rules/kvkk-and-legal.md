# KVKK (6698) ve Yardım Toplama (2860) Uyum Kuralları

Bu kural dosyası form, kimlik doğrulama, veritabanı şeması ve bağış ekranları için zorunludur.

1. **Veri Minimizasyonu:** Üye kayıt, iletişim ve sahiplendirme formlarında yalnızca sürecin yürütülmesi için zorunlu alanları (Ad-Soyad, E-posta, Telefon, Yaşam Koşulu Özeti) isteyin. T.C. Kimlik Numarası veya gereksiz özel nitelikli kişisel veri toplamayın.
2. **Aydınlatma ve Rıza:** Kişisel veri toplayan her formda `/kvkk` sayfasına tıklanabilir bağlantı ve aydınlatma metninin okunduğuna dair onay kutusu zorunludur. Pazarlama/duyuru izni varsa sahiplendirme onayından ayrı ve isteğe bağlı tutulmalıdır.
3. **Silme Hakkı (KVKK Md. 7 & 11):** Üye hesabım ekranında kullanıcıya verilerini indirme ve hesabını/başvurularını silme talebi oluşturma akışı bulunmalıdır.
4. **2860 Sayılı Yardım Toplama Kanunu:** Bağış/Destek ekranında dernek yönetim kurulunun yetkili makamdan (Valilik/Kaymakamlık ve üniversite içi faaliyetlerde ilgili rektörlük/kurum izni) alacağı izin numarası ve dönemi için açık bir bilgilendirme bandı yer almalıdır.
5. **Log Hijyeni:** `console.log` veya hata raporlarında kullanıcı e-postası, telefonu, IBAN veya başvuru notu yazdırılamaz.
