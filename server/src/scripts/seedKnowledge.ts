import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { getSupabaseClient } from '../config/supabase.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { logger } from '../config/logger.js';

export interface KnowledgeSeedEntry {
  slug: string;
  category:
    | 'general'
    | 'services'
    | 'availability'
    | 'faq'
    | 'technical'
    | 'profile'
    | 'expertise'
    | 'skills'
    | 'pricing'
    | 'projects'
    | 'experience'
    | 'education'
    | 'process';
  keywords: string;
  titleEn: string;
  titleId: string;
  contentEn: string;
  contentId: string;
}

export const KNOWLEDGE_SEEDS: KnowledgeSeedEntry[] = [
  {
    slug: 'about-dwi',
    category: 'profile',
    keywords: 'about, who is dwi, siapa dwi, profil, banjarmasin',
    titleEn: 'About Dwi',
    titleId: 'Tentang Dwi',
    contentEn:
      'Dwi (M. Dwi Cahya Winantio) is a freelance full-stack developer and digital entrepreneur based in Banjarmasin, Indonesia. He started in computer and network engineering, then grew into software engineering across web, mobile, AI, automation, databases, and deployment. He believes good digital products solve real problems, feel great to use, and create lasting value. His motto: "Don\'t stop when you\'re tired, stop when you\'re done."',
    contentId:
      'Dwi (M. Dwi Cahya Winantio) adalah freelance full-stack developer sekaligus digital entrepreneur yang berbasis di Banjarmasin, Indonesia. Ia memulai dari bidang teknik komputer dan jaringan, lalu berkembang ke software engineering mencakup web, mobile, AI, otomasi, database, dan deployment. Menurutnya produk digital yang baik harus menyelesaikan masalah nyata, nyaman digunakan, dan memberi nilai jangka panjang. Mottonya: "Jangan berhenti saat lelah, berhenti saat selesai."',
  },
  {
    slug: 'expertise-motion-systems',
    category: 'expertise',
    keywords: 'motion, animation, animasi, GSAP, system, sistem, ERP',
    titleEn: 'Motion & Business Systems Expertise',
    titleId: 'Keahlian Motion & Sistem Bisnis',
    contentEn:
      'Dwi is a full-stack developer who pairs clean engineering with motion that feels alive. He builds interactive, scroll-driven websites using GSAP, Motion (Framer Motion), Three.js, Rive, and smooth-scroll libraries, and he builds complete business systems such as ERP, cooperative platforms, marketplaces, dashboards, and admin CMS. His goal is animation that stays fast, restrained, and purposeful, backed by systems that are stable and easy to maintain.',
    contentId:
      'Dwi adalah full-stack developer yang memadukan engineering yang rapi dengan motion yang hidup. Ia membangun website interaktif berbasis scroll menggunakan GSAP, Motion (Framer Motion), Three.js, Rive, dan smooth scroll, sekaligus membangun sistem bisnis utuh seperti ERP, platform koperasi, marketplace, dashboard, dan CMS admin. Tujuannya animasi yang tetap cepat, elegan, dan bermakna, didukung sistem yang stabil dan mudah dirawat.',
  },
  {
    slug: 'tech-stack',
    category: 'skills',
    keywords: 'stack, technology, teknologi, laravel, next.js, react',
    titleEn: 'Core Tech Stack & Deployment',
    titleId: 'Tech Stack Utama & Deployment',
    contentEn:
      'Core stack: PHP, Laravel, Livewire, JavaScript, TypeScript, Next.js, React, Tailwind CSS, MySQL with Prisma, HTML5, GSAP, Motion, and Docker. Deployment experience includes cPanel, Railway, and VPS.',
    contentId:
      'Stack utama: PHP, Laravel, Livewire, JavaScript, TypeScript, Next.js, React, Tailwind CSS, MySQL dengan Prisma, HTML5, GSAP, Motion, dan Docker. Berpengalaman melakukan deployment lewat cPanel, Railway, dan VPS.',
  },
  {
    slug: 'services-overview',
    category: 'services',
    keywords: 'services, layanan, website, landing page, e-commerce, ERP, undangan',
    titleEn: 'Services Overview',
    titleId: 'Ringkasan Layanan',
    contentEn:
      'Dwi offers five services: (1) digital wedding invitations with RSVP, guest book, QR check-in, and countdown; (2) landing pages with CTA, contact form, maps, and basic SEO; (3) company profile or e-commerce sites with an admin CMS and optional cart, checkout, and payments; (4) ERP or e-learning systems with multi-user login, roles and permissions, dashboards, reports, and learning modules; (5) custom web applications such as CRM, HRIS, cooperative, inventory, finance, or booking systems with workflows, APIs, and third-party integrations. Initial consultation is free.',
    contentId:
      'Dwi menawarkan lima layanan: (1) undangan pernikahan digital dengan RSVP, buku tamu, check-in QR, dan hitung mundur; (2) landing page dengan CTA, form kontak, peta, dan SEO dasar; (3) company profile atau e-commerce dengan admin CMS serta opsi keranjang, checkout, dan pembayaran; (4) sistem ERP atau e-learning dengan login multi-user, role dan permission, dashboard, laporan, dan modul pembelajaran; (5) aplikasi web custom seperti CRM, HRIS, koperasi, inventory, keuangan, atau booking dengan workflow, API, dan integrasi pihak ketiga. Konsultasi awal gratis.',
  },
  {
    slug: 'pricing-estimates',
    category: 'pricing',
    keywords: 'price, harga, biaya, cost, berapa',
    titleEn: 'Estimated Starting Prices',
    titleId: 'Estimasi Harga Mulai Dari',
    contentEn:
      'Estimated starting prices (final quote depends on scope): wedding invitation IDR 80,000-200,000; landing page IDR 300,000-1,000,000; company profile or e-commerce from IDR 500,000-1,000,000+; ERP or e-learning IDR 1,500,000-10,000,000+; custom web systems are negotiable. Always present these as estimates, not fixed prices.',
    contentId:
      'Estimasi harga mulai dari (harga final tergantung ruang lingkup): undangan pernikahan Rp80.000-200.000; landing page Rp300.000-1.000.000; company profile atau e-commerce mulai Rp500.000-1.000.000+; ERP atau e-learning Rp1.500.000-10.000.000+; sistem web custom bersifat negosiasi. Selalu sampaikan sebagai estimasi, bukan harga pasti.',
  },
  {
    slug: 'project-kopi-nearme',
    category: 'projects',
    keywords: 'kopi nearme, singapore, coffee, location',
    titleEn: 'Project: Kopi Nearme',
    titleId: 'Proyek: Kopi Nearme',
    contentEn:
      'Kopi Nearme (2026, web application, Singapore) is a hyperlocal coffee discovery platform that connects coffee lovers with nearby coffee shops, cafes, and roasteries in real time, helping them find quiet work-from-cafe spots, aesthetic hangouts, or grab-and-go stops. Dwi was the full-stack developer, working with a Singapore-based team.',
    contentId:
      'Kopi Nearme (2026, aplikasi web, Singapura) adalah platform penemuan kedai kopi hyperlocal yang menghubungkan pecinta kopi dengan coffee shop, kafe, dan roastery terdekat secara real-time, mulai dari tempat kerja yang tenang, tempat nongkrong estetik, sampai kedai cepat saji. Dwi berperan sebagai full-stack developer bersama tim di Singapura.',
  },
  {
    slug: 'project-wedding-invitation-platform',
    category: 'projects',
    keywords: 'wedding, undangan, template',
    titleEn: 'Project: Digital Wedding Invitation Platform',
    titleId: 'Proyek: Platform Undangan Pernikahan Digital',
    contentEn:
      'Digital Wedding Invitation Platform (2026, concept project) explores a template system for online invitations with RSVP, guest wishes, and a photo gallery. Dwi built it end to end as full-stack developer.',
    contentId:
      'Platform Undangan Pernikahan Digital (2026, proyek konsep) mengeksplorasi sistem template untuk undangan online dengan RSVP, ucapan tamu, dan galeri foto. Dwi mengerjakannya penuh sebagai full-stack developer.',
  },
  {
    slug: 'project-koperasi-pasti',
    category: 'projects',
    keywords: 'koperasi, cooperative, KSPPS, company profile',
    titleEn: 'Project: Koperasi Pasti',
    titleId: 'Proyek: Koperasi Pasti',
    contentEn:
      'Koperasi Pasti (2026, company profile) is a modern landing website for KSPPS Inovasi Pasti Nusantara that builds trust and digital presence, presenting savings, financing, and cooperative products in a professional, responsive experience. Built by Dwi as full-stack developer for PT. Intira Group.',
    contentId:
      'Koperasi Pasti (2026, company profile) adalah website landing modern untuk KSPPS Inovasi Pasti Nusantara yang membangun kepercayaan dan kehadiran digital, menampilkan layanan simpanan, pembiayaan, dan produk koperasi secara profesional dan responsif. Dikerjakan Dwi sebagai full-stack developer untuk PT. Intira Group.',
  },
  {
    slug: 'project-jepret',
    category: 'projects',
    keywords: 'jepret, photography, marketplace, fotografer',
    titleEn: 'Project: Jepret',
    titleId: 'Proyek: Jepret',
    contentEn:
      'Jepret (2026, digital marketplace) is a platform where photographers upload, store, manage, and sell their photos at prices they set, while buyers discover and purchase photos in one place. Dwi serves as project manager.',
    contentId:
      'Jepret (2026, marketplace digital) adalah platform tempat fotografer mengunggah, menyimpan, mengelola, dan menjual foto dengan harga yang mereka tentukan, sementara pembeli bisa menemukan dan membeli foto di satu tempat. Dwi berperan sebagai project manager.',
  },
  {
    slug: 'project-bakin',
    category: 'projects',
    keywords: 'bakin, banjarmasin kini, super app, ui/ux',
    titleEn: 'Project: BAKIN (Banjarmasin Kini)',
    titleId: 'Proyek: BAKIN (Banjarmasin Kini)',
    contentEn:
      'BAKIN (Banjarmasin Kini) (2025, mobile UI/UX concept) is a unified public-service super-app concept for the Banjarmasin city government, covering real-time citizen reports, emergency access, public administration, and support for local SMEs. Dwi was the mobile UI/UX designer.',
    contentId:
      'BAKIN (Banjarmasin Kini) (2025, konsep UI/UX mobile) adalah konsep super-app layanan publik terpadu untuk Pemerintah Kota Banjarmasin, mencakup pelaporan warga real-time, akses tanggap darurat, administrasi publik, dan dukungan UMKM lokal. Dwi berperan sebagai mobile UI/UX designer.',
  },
  {
    slug: 'project-mosh-madness',
    category: 'projects',
    keywords: 'mosh madness, streetwear, clothing, framer motion',
    titleEn: 'Project: Mosh Madness',
    titleId: 'Proyek: Mosh Madness',
    contentEn:
      'Mosh Madness (2026, web design) is a streetwear brand website with a dark-artistic identity, built with Next.js App Router, Framer Motion animations, Lenis smooth scroll, ImageKit for assets, and Prisma/MySQL, deployed on Railway. Dwi was the full-stack developer.',
    contentId:
      'Mosh Madness (2026, web design) adalah website brand streetwear dengan identitas visual dark-artistic, dibangun dengan Next.js App Router, animasi Framer Motion, smooth scroll Lenis, ImageKit untuk aset, dan Prisma/MySQL, di-deploy di Railway. Dwi berperan sebagai full-stack developer.',
  },
  {
    slug: 'project-sumber-sehat-sejahtera',
    category: 'projects',
    keywords: 'pharmacy, farmasi, company profile, filament',
    titleEn: 'Project: PT Sumber Sehat Sejahtera',
    titleId: 'Proyek: PT Sumber Sehat Sejahtera',
    contentEn:
      'PT Sumber Sehat Sejahtera (2026, company profile) is a company profile website for a pharmaceutical distributor in Banjarmasin, built with Laravel, Livewire, Tailwind CSS, and Filament CMS to strengthen credibility and simplify content management. Dwi was the full-stack developer.',
    contentId:
      'PT Sumber Sehat Sejahtera (2026, company profile) adalah website company profile untuk distributor farmasi di Banjarmasin, dibangun dengan Laravel, Livewire, Tailwind CSS, dan Filament CMS untuk memperkuat kredibilitas dan mempermudah pengelolaan konten. Dwi berperan sebagai full-stack developer.',
  },
  {
    slug: 'experience',
    category: 'experience',
    keywords: 'career, pengalaman, kerja, work history',
    titleEn: 'Work Experience',
    titleId: 'Pengalaman Kerja',
    contentEn:
      'Since 2026 Dwi works as a Software Engineer at PT. Intira Group. From 2023 to 2026 he was IT Support Staff in Logistics at PT. Sumber Sehat Sejahtera, and in 2022-2023 he interned in IT Support at Diskominfotik Kota Banjarmasin. Alongside this he runs his own freelance practice building websites and systems for clients, including international clients.',
    contentId:
      'Sejak 2026 Dwi bekerja sebagai Software Engineer di PT. Intira Group. Pada 2023-2026 ia menjadi Staff IT Support bagian Logistics di PT. Sumber Sehat Sejahtera, dan pada 2022-2023 magang IT Support di Diskominfotik Kota Banjarmasin. Di samping itu ia menjalankan praktik freelance membangun website dan sistem untuk klien, termasuk klien internasional.',
  },
  {
    slug: 'education-certifications',
    category: 'education',
    keywords: 'education, pendidikan, sertifikasi, university, kuliah',
    titleEn: 'Education & Certifications',
    titleId: 'Pendidikan & Sertifikasi',
    contentEn:
      'Dwi studies Informatics at Universitas Islam Kalimantan Muhammad Arsyad Al Banjari (UNISKA) since 2023 and graduated from SMK 1 Muhammadiyah Banjarmasin (2020-2023). Certifications: AWS DevOps & AI Practitioner, GLC 22 (Grounded Leadership Coaching), and 1st place Informatic Engineering at highschool level.',
    contentId:
      'Dwi kuliah Informatika di Universitas Islam Kalimantan Muhammad Arsyad Al Banjari (UNISKA) sejak 2023 dan lulus dari SMK 1 Muhammadiyah Banjarmasin (2020-2023). Sertifikasi: AWS DevOps & AI Practitioner, GLC 22 (Grounded Leadership Coaching), dan juara 1 Informatic Engineering tingkat SMK.',
  },
  {
    slug: 'work-process',
    category: 'process',
    keywords: 'process, cara kerja, workflow, principles',
    titleEn: 'Work Process & Principles',
    titleId: 'Cara Kerja & Prinsip',
    contentEn:
      "Dwi works on three principles: understand before building (solve the right problem instead of piling on features); keep it simple, right, and sustainable (effective, easy-to-maintain solutions without needless complexity); and keep control in the client's hands (projects ship with a CMS so content can be updated without depending on a developer).",
    contentId:
      'Dwi bekerja dengan tiga prinsip: pahami sebelum membangun (menjawab masalah yang tepat, bukan menambah fitur); sederhana, tepat, dan berkelanjutan (solusi efektif dan mudah dirawat tanpa kompleksitas berlebih); dan kendali tetap di tangan klien (proyek dilengkapi CMS agar konten bisa diperbarui tanpa bergantung pada developer).',
  },
];

export async function migrateLegacyKnowledgeDocs(): Promise<number> {
  const supabase = getSupabaseClient();
  const { data: legacyDocs, error } = await supabase
    .from('knowledge_docs')
    .select('*')
    .or('title_en.eq.,content_en.eq.');
  throwIfDbError(error);

  let migrated = 0;
  for (const doc of legacyDocs || []) {
    const update: Record<string, unknown> = {};
    if (!doc.title_en && doc.title) {
      update.title_en = doc.title;
    }
    if (!doc.content_en && doc.content) {
      update.content_en = doc.content;
    }
    if (!doc.source) {
      update.source = 'admin';
    }
    if (Object.keys(update).length > 0) {
      const { error: updErr } = await supabase.from('knowledge_docs').update(update).eq('id', doc.id);
      throwIfDbError(updErr);
      migrated++;
    }
  }
  return migrated;
}

export async function runSeedKnowledge(): Promise<{
  migrated: number;
  upserted: number;
  skippedAdmin: number;
}> {
  const supabase = getSupabaseClient();
  const migrated = await migrateLegacyKnowledgeDocs();
  let upserted = 0;
  let skippedAdmin = 0;

  for (const item of KNOWLEDGE_SEEDS) {
    const { data: existing, error: findErr } = await supabase
      .from('knowledge_docs')
      .select('id, source, is_active')
      .eq('slug', item.slug)
      .maybeSingle();
    throwIfDbError(findErr);

    if (existing && existing.source === 'admin') {
      skippedAdmin++;
      continue;
    }

    const tags = item.keywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const { error: upErr } = await supabase.from('knowledge_docs').upsert(
      {
        slug: item.slug,
        category: item.category,
        keywords: item.keywords,
        tags,
        title: item.titleEn,
        title_en: item.titleEn,
        title_id: item.titleId,
        content: item.contentEn,
        content_en: item.contentEn,
        content_id: item.contentId,
        source: 'seed',
        is_active: existing ? existing.is_active : true,
      },
      { onConflict: 'slug' }
    );
    throwIfDbError(upErr);
    upserted++;
  }

  return { migrated, upserted, skippedAdmin };
}

const isCli = process.argv[1]?.includes('seedKnowledge');
if (isCli) {
  (async () => {
    await connectDatabase();
    const res = await runSeedKnowledge();
    logger.info(res, 'Knowledge base bilingual seed complete');
    await disconnectDatabase();
  })().catch((err) => {
    logger.error({ err }, 'Knowledge base seed failed');
    process.exit(1);
  });
}
