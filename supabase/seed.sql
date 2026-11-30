-- =============================================================================
-- Üniversite Hayvan Hakları Derneği — İsteğe Bağlı Başlangıç Örnek Verisi (Seed)
-- Not: 0001_initial_schema.sql ve 0002_phase2_schema_and_rls.sql uygulandıktan sonra
-- Supabase SQL Editor üzerinden güvenle (idempotent / ON CONFLICT DO NOTHING) çalıştırılabilir.
-- =============================================================================

-- 1. Sahiplendirme İlanları (INITIAL_ANIMALS — 6 kayıt)
insert into public.animals (
  slug,
  name,
  species,
  age_months,
  gender,
  shoulder_height_cm,
  size_label,
  sterilized,
  vaccinated,
  vaccines,
  has_microchip,
  has_passport,
  energy_level,
  special_care_note,
  cat_friendly,
  dog_friendly,
  apartment_friendly,
  temperament_summary,
  story,
  location_note,
  status,
  image_url,
  gallery_urls
)
values
  (
    'ozzy',
    'Ozzy',
    'kopek',
    24,
    'erkek',
    48,
    'Orta Boy (~48 cm)',
    true,
    true,
    array['karma', 'kuduz', 'ic_dis_parazit', 'bronsin']::text[],
    true,
    true,
    'orta',
    null,
    true,
    true,
    true,
    'İnsan canlısı, tasma yürüyüşüne alışık, sakin mizaçlı',
    'Kampüs yemekhanesi çevresinde büyüyen Ozzy, tüm iç-dış parazit ve karma aşıları tamamlandıktan sonra geçici yuvada ev hayatına uyum sağladı. Apartman düzenine ve diğer hayvanlara karşı oldukça saygılıdır.',
    'Bornova Geçici Yuva',
    'hazir',
    '/images/pets/ozzy.svg',
    array['/images/pets/ozzy.svg']::text[]
  ),
  (
    'tarik',
    'Tarık',
    'kedi',
    14,
    'erkek',
    null,
    'Tekir · Orta Yapılı',
    true,
    true,
    array['karma', 'kuduz', 'ic_dis_parazit', 'losemi']::text[],
    false,
    true,
    'orta',
    null,
    true,
    false,
    true,
    'Meraklı, kucak seven, kum eğitimi tam',
    'Mühendislik fakültesi bahçesinde sol patisindeki küçük yaralanma nedeniyle tedaviye alınan Tarık, tamamen iyileşti. Pencere önü güneşlenmeyi ve diğer kedilerle oyun oynamayı çok seviyor.',
    'Kampüs Revir Alanı',
    'acil',
    '/images/pets/tarik.svg',
    array['/images/pets/tarik.svg']::text[]
  ),
  (
    'maya',
    'Maya',
    'kopek',
    18,
    'disi',
    42,
    'Orta-Küçük (~42 cm)',
    true,
    true,
    array['karma', 'kuduz', 'ic_dis_parazit']::text[],
    true,
    true,
    'hareketli',
    null,
    false,
    true,
    true,
    'Oyuncu, enerjik, temel itaat komutlarını biliyor',
    'Kütüphane çimlerinin neşesi Maya, çok zeki ve öğrenmeye açık bir dostumuz. Günlük düzenli yürüyüş yapabilecek aktif bir aile veya öğrenci eviyle harika bir bağ kuracaktır.',
    'Topluluk Yaşam Alanı',
    'hazir',
    '/images/pets/maya.svg',
    array['/images/pets/maya.svg']::text[]
  ),
  (
    'pamuk',
    'Pamuk',
    'kedi',
    5,
    'disi',
    null,
    'Yavru · Küçük',
    false,
    true,
    array['karma', 'ic_dis_parazit']::text[],
    false,
    true,
    'hareketli',
    'Yavru olduğu için 2. karma ve kuduz takvimi devam ediyor.',
    true,
    true,
    true,
    'Sosyal, uysal, yavru olduğu için kısırlaştırma takipli',
    'Yağmurlu bir gecede yurt girişinde bulunan Pamuk, ilk aşılarını oldu. Yaşı dolduğunda derneğimizin anlaşmalı kliniğinde ücretsiz kısırlaştırma desteğiyle ömürlük yuvasını arıyor.',
    'Gönüllü Geçici Yuva',
    'acil',
    '/images/pets/pamuk.svg',
    array['/images/pets/pamuk.svg']::text[]
  ),
  (
    'komur',
    'Kömür',
    'kopek',
    42,
    'erkek',
    56,
    'Büyük Boy (~56 cm)',
    true,
    true,
    array['karma', 'kuduz', 'ic_dis_parazit']::text[],
    true,
    true,
    'sakin',
    'Ortopedik operasyon sonrası fizik tedavi ve eklem destekli mama takibi.',
    false,
    true,
    false,
    'Sadık, koruyucu, bahçeli ev için çok uygun',
    'Kampüs dışı trafik kazası sonrası ortopedik operasyon geçiren Kömür fizik tedavi sürecinin son haftasında. Geniş alanları ve doğa yürüyüşlerini seven sakin bir yetişkindir.',
    'Anlaşmalı Klinik / Bakım',
    'tedavide',
    '/images/pets/komur.svg',
    array['/images/pets/komur.svg']::text[]
  ),
  (
    'findik',
    'Fındık',
    'kedi',
    30,
    'disi',
    null,
    'Sarman · Yetişkin',
    true,
    true,
    array['karma', 'kuduz', 'ic_dis_parazit']::text[],
    true,
    true,
    'sakin',
    null,
    true,
    true,
    true,
    'Sessiz, uyumlu, ev ortamına tamamen hazır',
    'Edebiyat fakültesi önünde yıllardır gönüllülerimizce beslenen Fındık, soğuk kış ayları öncesi sıcak bir ev arıyor. Gürültüsüz, dingin bir mizaca sahiptir.',
    'Gönüllü Geçici Yuva',
    'hazir',
    '/images/pets/findik.svg',
    array['/images/pets/findik.svg']::text[]
  )
on conflict (slug) do nothing;

-- 2. Bağış Kampanyaları (DONATION_CAMPAIGNS — 3 kayıt)
insert into public.donation_campaigns (
  slug,
  title,
  description,
  target_amount_try,
  collected_amount_try,
  permit_reference,
  category,
  is_active
)
values
  (
    'kis-mama-destegi',
    'Kış Dönemi Kampüs Besleme Noktaları Mama Fonu',
    'Kampüsteki 18 besleme noktasında soğuk havalarda artan kuru mama ve yaş mama ihtiyacını karşılamak için oluşturulan şeffaf destek fonu.',
    45000,
    29400,
    '2860 Sayılı Kanun İzin Referansı Bekleniyor',
    'mama',
    true
  ),
  (
    'ortopedik-tedavi-fonu',
    'Acil Veteriner Müdahale ve Ortopedik Tedavi Desteği',
    'Trafik kazası veya enfeksiyon nedeniyle kliniğe alınan kampüs dostlarımızın ameliyat, röntgen ve ilaç giderleri.',
    60000,
    41250,
    '2860 Sayılı Kanun İzin Referansı Bekleniyor',
    'tedavi',
    true
  ),
  (
    'kisirlastirma-seferberligi',
    'Sonbahar–Kış Kısırlaştırma ve Aşılama Seferberliği',
    'Popülasyon kontrolü ve sağlıklı yaşam için belediye ve anlaşmalı klinik iş birliğiyle yürütülen kısırlaştırma programı.',
    35000,
    24800,
    '2860 Sayılı Kanun İzin Referansı Bekleniyor',
    'kisirlastirma',
    true
  )
on conflict (slug) do nothing;

-- 3. Haberler & Duyurular (NEWS_POSTS — 4 kayıt)
insert into public.news_posts (
  slug,
  title,
  excerpt,
  content,
  category,
  published_at,
  read_time,
  photos,
  is_published
)
values
  (
    'kasim-ayi-saha-ve-bakim-raporu',
    'Kasım Ayı Saha Çalışması: 18 Besleme Noktası Yenilendi',
    'Gönüllü öğrencilerimizle kampüs genelindeki kulübe ve mama odaklarını elden geçirdik, 22 kampüs dostumuzun parazit ve aşı kontrollerini tamamladık.',
    E'Kasım ayı boyunca Bornova kampüsünün tüm fakülte çevrelerinde yer alan 18 besleme ve su noktası gönüllü ekiplerimiz tarafından temizlendi, yağmur korumalı kulübelerin yalıtım panelleri yenilendi.\n\nSaha taramalarımızda tedavi ve aşılama takvimi gelen 22 kedi ve köpeğin iç-dış parazit uygulamaları ile kuduz/karma aşıları anlaşmalı veteriner hekimlerimiz eşliğinde tamamlandı. Yeni gönüllü vardiyalarına katılmak isteyen öğrencilerimiz İletişim sayfasından bize ulaşabilir.',
    'Saha',
    '2026-11-24T12:00:00Z'::timestamptz,
    '3 dk okuma',
    array['/images/pets/tarik.svg', '/images/pets/ozzy.svg', '/images/pets/pamuk.svg']::text[],
    true
  ),
  (
    'kampus-tanisma-ve-besleme-etkinligi',
    'Kış Dönemi Tanışma Toplantısı ve Besleme Rotası Etkinliği',
    'Yeni dönem öğrenci kulübü üyelerimizle Prof. Dr. Yusuf Vardar MÖTBE önünde buluşup saha vardiyalarını ve hak savunuculuğu atölyelerini planlıyoruz.',
    E'Yeni akademik dönemin ilk geniş katılımlı tanışma buluşmasını Prof. Dr. Yusuf Vardar MÖTBE Kültür Merkezi önünde gerçekleştiriyoruz. Etkinlikte yeni katılan arkadaşlarımıza kampüs besleme rotaları, acil yaralı hayvan müdahale protokolü ve geçici yuva sorumlulukları aktarılacak.\n\nToplantı sonrasında fakülte gruplarına ayrılarak akşam besleme turu yapılacak; düzenli vardiya almak isteyen gönüllülerimiz için haftalık koordinasyon grupları oluşturulacaktır.',
    'Etkinlik',
    '2026-11-18T14:00:00Z'::timestamptz,
    '2 dk okuma',
    array[]::text[],
    true
  ),
  (
    'kayip-ilani-zeytin-bornova',
    'Kayıp İlanı: Küçükpark Çevresinde Turuncu Tasmalı Tekir (Zeytin)',
    '21 Kasım akşamı Bornova Küçükpark civarında görülen, sol kulağı hafif çentikli zeytin gözlü tekir kedi aranıyor. Görenlerin iletişim hattımızdan ulaşmasını rica ederiz.',
    E'21 Kasım akşam saatlerinde Bornova Küçükpark – Süvari Caddesi kesişiminde kaybolan 2 yaşındaki kısırlaştırılmış tekir kedimiz Zeytin aranmaktadır. Üzerinde zilsiz turuncu güvenlik tasması bulunmakta olup sol kulağında küçük bir çentik vardır.\n\nİnsanlara karşı çekingen davranabileceğinden ani hareket etmeden fotoğrafını çekip acil ihbar hattımız veya İletişim sayfamız üzerinden konum paylaşmanız çok değerlidir.',
    'Kayıp İlanı',
    '2026-11-21T18:00:00Z'::timestamptz,
    '1 dk okuma',
    array['/images/pets/findik.svg']::text[],
    true
  ),
  (
    'boncuk-ve-duman-yuvalandi',
    'Mutlu Son: Boncuk ve Duman Ömürlük Yuvalarına Kavuştu',
    'Geçtiğimiz ay yoğun bakımdan çıkan iki yavrumuz, ön görüşme ve ev ziyareti süreçlerinin ardından yeni aileleriyle buluştu.',
    E'Ekim ayında fakülte bahçesinde enfeksiyon tedavisine alınan Boncuk ve Duman, üç haftalık klinik ve gönüllü geçici yuva bakımının ardından tamamen sağlıklarına kavuştu.\n\nSahiplendirme komisyonumuzun gerçekleştirdiği ön görüşme ve güvenli pencere/balkon kontrollerinin ardından her iki dostumuz da İzmir içinde ömürlük yuvalarına uğurlandı. Geçici yuva desteği veren tüm öğrencilerimize teşekkür ederiz.',
    'Mutlu Son',
    '2026-11-10T10:00:00Z'::timestamptz,
    '4 dk okuma',
    array['/images/pets/findik.svg', '/images/pets/maya.svg']::text[],
    true
  )
on conflict (slug) do nothing;

-- 4. Varsayılan Site İçerikleri ve 2860 Bağış Ayarları (site_settings)
insert into public.site_settings (
  id,
  site_content,
  donation_settings
)
values (
  'default',
  '{
    "contactEmail": "euhayvanhaklari@gmail.com",
    "emergencyPhone": "",
    "cityLocation": "İzmir / Bornova — Ege Üniversitesi Kampüsü",
    "homeHeroTitleLead": "Kampüsteki her canlı için",
    "homeHeroTitleHighlight": "tür ayrımı gözetmeyen",
    "homeHeroTitleEnd": "yaşam hakkı ve şeffaf dayanışma.",
    "homeHeroSubtitle": "Ege Üniversitesi kampüsündeki tüm canlılar için tür ayrımı gözetmeyen yaşam hakkı, tedavi ve şeffaf sahiplendirme dayanışması.",
    "feedingPointsCount": 18,
    "homeShelterCardTitle": "Tedavi, Kısırlaştırma ve Geçici Yuva Ağı",
    "homeShelterCardBody": "Bornova kampüs içi acil durumlarda ilk müdahaleyi anlaşmalı veteriner kliniklerimizde yapıyor, iyileşme sürecinde gönüllü öğrenci evlerinde güvenli bakım sağlıyoruz.",
    "shelterPageTitle": "Barınağımız ve Geçici Yuva Sistemimiz",
    "shelterPageIntro": "Klasik kapalı kafes barınaklar yerine; tedavi sonrası iyileşme alanı, kampüs içi güvenli besleme noktaları ve gönüllü öğrenci geçici yuva ağı ile çalışıyoruz.",
    "shelterVisitingHours": "Hafta sonları 13:00–16:00 saatleri arasında gönüllü koordinasyonu ile tanışma ve sosyalleştirme ziyaretleri düzenlenir.",
    "shelterVolunteerCtaTitle": "Geçici Yuva veya Besleme Gönüllüsü Olmak İster misiniz?",
    "shelterVolunteerCtaBody": "Haftada birkaç saatinizi ayırarak bir canın iyileşme sürecine doğrudan destek olabilirsiniz.",
    "aboutMissionParagraph": "2017 yılından bu yana Ege Üniversitesi kampüsünde ve çevresinde yaşayan tüm canlıların (kedi, köpek, kuş ve küçük canlılar) beslenme, aşılama, kısırlaştırma, tedavi ve sorumlu sahiplendirme süreçlerini gönüllü öğrenciler ve uzman veteriner hekimlerle birlikte yürütmektedir.",
    "aboutSealParagraph": "Dairesel akademik mührümüzde yer alan köpek, kedi, kuşlar ve negatif alandaki tavşan/küçük canlı silüetleri topluluğumuzun tür ayrımı gözetmeyen yaşam hakkı savunusunu simgeler."
  }'::jsonb,
  '{
    "donationPlatformUrl": "https://www.mamakumbarasi.com/ege-universitesi-hayvan-haklari-toplulugu",
    "donationPlatformLabel": "MamaKumbarası — Ege Üniversitesi Hayvan Hakları Topluluğu",
    "ibanNumber": "",
    "ibanAccountHolder": "Ege Üniversitesi Hayvan Hakları Topluluğu",
    "bankName": "",
    "donationPermitNumber": "2860 sayılı Kanun kapsamında yetkili makam izin bilgisi yönetim panelinden tanımlanır.",
    "onlineDonationPreviewEnabled": false
  }'::jsonb
)
on conflict (id) do nothing;
