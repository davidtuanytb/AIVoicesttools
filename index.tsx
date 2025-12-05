import React, { useState, useMemo, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Modality } from "@google/genai";

// --- TYPES ---
interface Voice {
  id: string;
  apiId: string;
  name: string;
  description: string;
}

interface GenerateSpeechParams {
  text: string;
  voiceId: string;
  speed: number;
  pitch: number;
  isSSML: boolean;
  apiKey: string;
}

// --- CONSTANTS ---
const LANGUAGE_NAMES: Record<string, string> = {
  vi: "Tiếng Việt (Vietnamese)",
  en: "English",
  zh: "Chinese (中文)",
  es: "Spanish (Español)",
  fr: "French (Français)",
  de: "German (Deutsch)",
  it: "Italian (Italiano)",
  pt: "Portuguese (Português)",
  ru: "Russian (Русский)",
  ja: "Japanese (日本語)",
  ko: "Korean (한국어)",
  ar: "Arabic (العربية)",
  hi: "Hindi (हिन्दी)",
  bn: "Bengali (বাংলা)",
  id: "Indonesian (Bahasa Indonesia)",
  tr: "Turkish (Türkçe)",
  nl: "Dutch (Nederlands)",
  pl: "Polish (Polski)",
  sv: "Swedish (Svenska)",
  no: "Norwegian (Norsk)",
  da: "Danish (Dansk)",
  fi: "Finnish (Suomi)",
  el: "Greek (Ελληνικά)",
  cs: "Czech (Čeština)",
  hu: "Hungarian (Magyar)",
  ro: "Romanian (Română)",
  th: "Thai (ไทย)",
  he: "Hebrew (עברית)",
  uk: "Ukrainian (Українська)",
  ms: "Malay (Bahasa Melayu)",
  fa: "Persian (فارسی)",
  fil: "Filipino (Tagalog)",
  af: "Afrikaans",
  bg: "Bulgarian (Български)",
  ca: "Catalan (Català)",
  hr: "Croatian (Hrvatski)",
  et: "Estonian (Eesti)",
  gl: "Galician (Galego)",
  is: "Icelandic (Íslenska)",
  lt: "Lithuanian (Lietuvių)",
  lv: "Latvian (Latviešu)",
  mk: "Macedonian (Македонски)",
  sk: "Slovak (Slovenčina)",
  sl: "Slovenian (Slovenščina)",
  sr: "Serbian (Српски)",
  sw: "Swahili (Kiswahili)",
  ur: "Urdu (اردو)",
  gu: "Gujarati (ગુજરાતી)",
  kn: "Kannada (ಕನ್ನಡ)",
  ml: "Malayalam (മലയാളം)",
  mr: "Marathi (मराठी)",
  ta: "Tamil (தமிழ்)",
  te: "Telugu (తెలుగు)",
  jv: "Javanese (Basa Jawa)"
};

const VOICES_BY_LANGUAGE: Record<string, { male: Voice[], female: Voice[] }> = {
  vi: {
    female: [
      { id: 'vi-female-1', apiId: 'Kore', name: 'Mai Linh (Miền Bắc)', description: 'Giọng nữ miền Bắc, ấm áp, truyền cảm.' },
      { id: 'vi-female-2', apiId: 'Zephyr', name: 'Thảo Vy (Miền Nam)', description: 'Giọng nữ miền Nam, trẻ trung, trong trẻo.' },
      { id: 'vi-female-3', apiId: 'Kore', name: 'Nữ Tướng Trưng Vương', description: 'Giọng nữ hào hùng, uy nghiêm, hiệu triệu ba quân.' },
      { id: 'vi-female-4', apiId: 'Zephyr', name: 'Mẫu Nghi Thiên Hạ', description: 'Giọng hiền hậu, bao dung, đầy quyền uy của bậc mẫu nghi.' },
      { id: 'vi-female-5', apiId: 'Zephyr', name: 'Tiên Nữ Giáng Trần', description: 'Giọng trong trẻo, bay bổng, thoát tục tựa sương khói.' },
      { id: 'vi-female-6', apiId: 'Kore', name: 'Nữ Sĩ Cung Đình', description: 'Giọng thanh tao, văn vẻ, thích hợp ngâm thơ cổ.' },
      { id: 'vi-female-7', apiId: 'Zephyr', name: 'Cô Tấm (Kể chuyện)', description: 'Giọng ngọt ngào, dịu dàng, kể chuyện cổ tích.' },
      { id: 'vi-female-8', apiId: 'Kore', name: 'Bà Kể Chuyện Xưa', description: 'Giọng trầm ổn, chậm rãi, hoài niệm về quá khứ.' },
      { id: 'vi-female-9', apiId: 'Zephyr', name: 'Công Chúa Kiêu Sa', description: 'Giọng đài các, sang trọng, mang nét kiêu kỳ quý tộc.' },
      { id: 'vi-female-10', apiId: 'Kore', name: 'Thôn Nữ Dân Dã', description: 'Giọng mộc mạc, chân chất, vui tươi nơi thôn dã.' },
      { id: 'vi-female-11', apiId: 'Zephyr', name: 'Ca Nương Phố Cổ', description: 'Giọng luyến láy, nghệ thuật, đậm chất ca trù thăng long.' },
      { id: 'vi-female-12', apiId: 'Kore', name: 'Nữ Hiệp Giang Hồ', description: 'Giọng lạnh lùng, dứt khoát, bí ẩn và sắc bén.' }
    ],
    male: [
      { id: 'vi-male-1', apiId: 'Puck', name: 'Minh Quang (Miền Bắc)', description: 'Giọng nam miền Bắc, rõ ràng, dứt khoát.' },
      { id: 'vi-male-2', apiId: 'Charon', name: 'Hoàng Dũng (Miền Nam)', description: 'Giọng nam miền Nam, trầm ấm, đáng tin cậy.' },
      { id: 'vi-male-3', apiId: 'Fenrir', name: 'Bảo Long (Miền Bắc)', description: 'Giọng nam miền Bắc, trung tính, tự nhiên.' },
      { id: 'vi-male-4', apiId: 'Charon', name: 'Lão Tướng Bạch Đằng', description: 'Giọng già dặn, uy nghiêm, dày dạn sương gió chiến trường.' },
      { id: 'vi-male-5', apiId: 'Fenrir', name: 'Hào Kiệt Lam Sơn', description: 'Giọng tráng sĩ, hào hùng, vang vọng như tiếng trống trận.' },
      { id: 'vi-male-6', apiId: 'Charon', name: 'Quân Vương Thăng Long', description: 'Giọng quyền lực, đanh thép, ra chiếu chỉ thiên hạ.' },
      { id: 'vi-male-7', apiId: 'Fenrir', name: 'Sử Gia Đại Việt', description: 'Giọng trầm mặc, sâu lắng, kể chuyện ngàn năm văn hiến.' },
      { id: 'vi-male-8', apiId: 'Puck', name: 'Tiểu Tướng Tiên Phong', description: 'Giọng trẻ trung, nhiệt huyết, xông pha trận mạc.' },
      { id: 'vi-male-9', apiId: 'Fenrir', name: 'Đạo Sĩ Ẩn Danh', description: 'Giọng hư ảo, thoát tục, bí ẩn nơi thâm sơn cùng cốc.' },
      { id: 'vi-male-10', apiId: 'Puck', name: 'Thuyết Khách Mưu Sĩ', description: 'Giọng lanh lợi, thuyết phục, sắc sảo như Khổng Minh.' },
      { id: 'vi-male-11', apiId: 'Charon', name: 'Võ Tướng Hét Ra Lửa', description: 'Giọng ồm ồm, mạnh mẽ, áp đảo kẻ thù.' },
      { id: 'vi-male-12', apiId: 'Puck', name: 'Thư Sinh Nho Nhã', description: 'Giọng nhẹ nhàng, văn vẻ, ngâm vịnh thơ phú.' },
      { id: 'vi-male-13', apiId: 'Charon', name: 'Ngư Tiều Canh Mục', description: 'Giọng mộc mạc, từng trải của người ẩn dật chốn quê.' }
    ]
  },
  en: {
    female: [
      { id: 'en-female-1', apiId: 'Kore', name: 'Kore', description: 'A standard, clear female voice.' },
      { id: 'en-female-2', apiId: 'Zephyr', name: 'Zephyr', description: 'A warm and friendly female voice.' },
    ],
    male: [
      { id: 'en-male-1', apiId: 'Puck', name: 'Puck', description: 'A youthful and energetic male voice.' },
      { id: 'en-male-2', apiId: 'Charon', name: 'Charon', description: 'A deep and authoritative male voice.' },
      { id: 'en-male-3', apiId: 'Fenrir', name: 'Fenrir', description: 'A mature and calm male voice.' },
    ]
  },
  zh: {
    female: [
      { id: 'zh-female-1', apiId: 'Kore', name: '小美 (Xiǎo Měi)', description: '标准女声，清晰甜美。' },
      { id: 'zh-female-2', apiId: 'Zephyr', name: '静怡 (Jìng Yí)', description: '温柔亲切的女声。' },
    ],
    male: [
      { id: 'zh-male-1', apiId: 'Puck', name: '浩然 (Hàorán)', description: '年轻活力的男声。' },
      { id: 'zh-male-2', apiId: 'Charon', name: '文博 (Wénbó)', description: '深沉稳重的男声。' },
    ]
  },
  es: {
    female: [{ id: 'es-female-1', apiId: 'Kore', name: 'Sofía', description: 'Voz femenina estándar y clara.' }],
    male: [{ id: 'es-male-1', apiId: 'Puck', name: 'Mateo', description: 'Voz masculina joven y enérgica.' }]
  },
  fr: {
    female: [{ id: 'fr-female-1', apiId: 'Kore', name: 'Chloé', description: 'Voix féminine standard et claire.' }],
    male: [{ id: 'fr-male-1', apiId: 'Puck', name: 'Lucas', description: 'Voix masculine jeune et énergique.' }]
  },
  de: {
    female: [{ id: 'de-female-1', apiId: 'Kore', name: 'Hanna', description: 'Standardmäßige, klare weibliche Stimme.' }],
    male: [{ id: 'de-male-1', apiId: 'Puck', name: 'Lukas', description: 'Junge und energische männliche Stimme.' }]
  },
  it: {
    female: [{ id: 'it-female-1', apiId: 'Kore', name: 'Sofia', description: 'Voce femminile standard e chiara.' }],
    male: [{ id: 'it-male-1', apiId: 'Puck', name: 'Leonardo', description: 'Voce maschile giovane ed energica.' }]
  },
  pt: {
    female: [{ id: 'pt-female-1', apiId: 'Kore', name: 'Alice', description: 'Voz feminina padrão e clara.' }],
    male: [{ id: 'pt-male-1', apiId: 'Puck', name: 'Miguel', description: 'Voz masculina jovem e energética.' }]
  },
  ru: {
    female: [{ id: 'ru-female-1', apiId: 'Kore', name: 'София (Sofia)', description: 'Стандартный, чистый женский голос.' }],
    male: [{ id: 'ru-male-1', apiId: 'Puck', name: 'Артём (Artyom)', description: 'Молодой и энергичный мужской голос.' }]
  },
  ja: {
    female: [{ id: 'ja-female-1', apiId: 'Kore', name: 'さくら (Sakura)', description: '標準的でクリアな女性の声。' }],
    male: [{ id: 'ja-male-1', apiId: 'Puck', name: 'ひろと (Hiroto)', description: '若々しくエネルギッシュな男性の声。' }]
  },
  ko: {
    female: [{ id: 'ko-female-1', apiId: 'Kore', name: '서아 (Seo-ah)', description: '표준적이고 선명한 여성 목소리.' }],
    male: [{ id: 'ko-male-1', apiId: 'Puck', name: '도윤 (Do-yun)', description: '젊고 활기찬 남성 목소리.' }]
  },
  ar: {
    female: [{ id: 'ar-female-1', apiId: 'Kore', name: 'فاطمة (Fatima)', description: 'صوت أنثوي قياسي وواضح.' }],
    male: [{ id: 'ar-male-1', apiId: 'Puck', name: 'محمد (Mohammed)', description: 'صوت ذكوري شاب وحيوي.' }]
  },
  hi: {
    female: [{ id: 'hi-female-1', apiId: 'Kore', name: 'साची (Sachi)', description: 'एक मानक, स्पष्ट महिला आवाज।' }],
    male: [{ id: 'hi-male-1', apiId: 'Puck', name: 'आरव (Aarav)', description: 'एक युवा और ऊर्जावान पुरुष आवाज।' }]
  },
  bn: {
    female: [{ id: 'bn-female-1', apiId: 'Kore', name: 'অনন্যা (Ananya)', description: 'একটি আদর্শ, স্পষ্ট মহিলা কণ্ঠস্বর।' }],
    male: [{ id: 'bn-male-1', apiId: 'Puck', name: 'আয়ান (Ayan)', description: 'একটি তরুণ এবং শক্তিশালী পুরুষ কণ্ঠস্বর।' }]
  },
  id: {
    female: [{ id: 'id-female-1', apiId: 'Kore', name: 'Adira', description: 'Suara wanita standar dan jelas.' }],
    male: [{ id: 'id-male-1', apiId: 'Puck', name: 'Bagas', description: 'Suara pria muda dan energik.' }]
  },
  tr: {
    female: [{ id: 'tr-female-1', apiId: 'Kore', name: 'Zeynep', description: 'Standart, net bir kadın sesi.' }],
    male: [{ id: 'tr-male-1', apiId: 'Puck', name: 'Yusuf', description: 'Genç ve enerjik bir erkek sesi.' }]
  },
  nl: {
    female: [{ id: 'nl-female-1', apiId: 'Kore', name: 'Emma', description: 'Een standaard, duidelijke vrouwenstem.' }],
    male: [{ id: 'nl-male-1', apiId: 'Puck', name: 'Noah', description: 'Een jeugdige en energieke mannenstem.' }]
  },
  pl: {
    female: [{ id: 'pl-female-1', apiId: 'Kore', name: 'Zuzanna', description: 'Standardowy, czysty głos kobiecy.' }],
    male: [{ id: 'pl-male-1', apiId: 'Puck', name: 'Antoni', description: 'Młody i energiczny głos męski.' }]
  },
  sv: {
    female: [{ id: 'sv-female-1', apiId: 'Kore', name: 'Alice', description: 'En standard, tydlig kvinnoröst.' }],
    male: [{ id: 'sv-male-1', apiId: 'Puck', name: 'William', description: 'En ungdomlig och energisk mansröst.' }]
  },
  no: {
    female: [{ id: 'no-female-1', apiId: 'Kore', name: 'Nora', description: 'En standard, klar kvinnestemme.' }],
    male: [{ id: 'no-male-1', apiId: 'Puck', name: 'Jakob', description: 'En ungdommelig og energisk mannsstemme.' }]
  },
  da: {
    female: [{ id: 'da-female-1', apiId: 'Kore', name: 'Ida', description: 'En standard, klar kvindestemme.' }],
    male: [{ id: 'da-male-1', apiId: 'Puck', name: 'William', description: 'En ungdommelig og energisk mandsstemme.' }]
  },
  fi: {
    female: [{ id: 'fi-female-1', apiId: 'Kore', name: 'Aino', description: 'Tavallinen, selkeä naisääni.' }],
    male: [{ id: 'fi-male-1', apiId: 'Puck', name: 'Leo', description: 'Nuorekas ja energinen miesääni.' }]
  },
  el: {
    female: [{ id: 'el-female-1', apiId: 'Kore', name: 'Μαρία (Maria)', description: 'Μια τυπική, καθαρή γυναικεία φωνή.' }],
    male: [{ id: 'el-male-1', apiId: 'Puck', name: 'Γιώργος (Giorgos)', description: 'Μια νεανική και ενεργητική ανδρική φωνή.' }]
  },
  cs: {
    female: [{ id: 'cs-female-1', apiId: 'Kore', name: 'Eliška', description: 'Standardní, čistý ženský hlas.' }],
    male: [{ id: 'cs-male-1', apiId: 'Puck', name: 'Jakub', description: 'Mladý a energický mužský hlas.' }]
  },
  hu: {
    female: [{ id: 'hu-female-1', apiId: 'Kore', name: 'Hanna', description: 'Standard, tiszta női hang.' }],
    male: [{ id: 'hu-male-1', apiId: 'Puck', name: 'Bence', description: 'Fiatalos és energikus férfihang.' }]
  },
  ro: {
    female: [{ id: 'ro-female-1', apiId: 'Kore', name: 'Maria', description: 'O voce feminină standard, clară.' }],
    male: [{ id: 'ro-male-1', apiId: 'Puck', name: 'Andrei', description: 'O voce masculină tânără și energică.' }]
  },
  th: {
    female: [{ id: 'th-female-1', apiId: 'Kore', name: 'มะลิ (Mali)', description: 'เสียงผู้หญิงมาตรฐานและชัดเจน' }],
    male: [{ id: 'th-male-1', apiId: 'Puck', name: 'อาร์ม (Arm)', description: 'เสียงผู้ชายที่อ่อนเยาว์และกระฉับกระเฉง' }]
  },
  he: {
    female: [{ id: 'he-female-1', apiId: 'Kore', name: 'תמר (Tamar)', description: 'קול נשי סטנדרטי וברור.' }],
    male: [{ id: 'he-male-1', apiId: 'Puck', name: 'דניאל (Daniel)', description: 'קול גברי צעיר ואנרגטי.' }]
  },
  uk: {
    female: [{ id: 'uk-female-1', apiId: 'Kore', name: 'Софія (Sofiia)', description: 'Стандартний, чистий жіночий голос.' }],
    male: [{ id: 'uk-male-1', apiId: 'Puck', name: 'Артем (Artem)', description: 'Молодий та енергійний чоловічий голос.' }]
  },
  ms: {
    female: [{ id: 'ms-female-1', apiId: 'Kore', name: 'Aisyah', description: 'Suara wanita yang standard dan jelas.' }],
    male: [{ id: 'ms-male-1', apiId: 'Puck', name: 'Adam', description: 'Suara lelaki yang muda dan bertenaga.' }]
  },
  fa: {
    female: [{ id: 'fa-female-1', apiId: 'Kore', name: 'فاطمه (Fatemeh)', description: 'صدای زنانه استاندارد و واضح.' }],
    male: [{ id: 'fa-male-1', apiId: 'Puck', name: 'امیرعلی (Amir Ali)', description: 'صدای مردانه جوان و پرانرژی.' }]
  },
  fil: {
    female: [{ id: 'fil-female-1', apiId: 'Kore', name: 'Althea', description: 'Isang standard at malinaw na boses ng babae.' }],
    male: [{ id: 'fil-male-1', apiId: 'Puck', name: 'Nathaniel', description: 'Isang bata at masiglang boses ng lalaki.' }]
  },
  af: {
    female: [{ id: 'af-female-1', apiId: 'Kore', name: 'Mia', description: "'n Standaard, duidelike vroulike stem." }],
    male: [{ id: 'af-male-1', apiId: 'Puck', name: 'Liam', description: "'n Jeugdige en energieke manlike stem." }]
  },
  bg: {
    female: [{ id: 'bg-female-1', apiId: 'Kore', name: 'Виктория (Viktoria)', description: 'Стандартен, ясен женски глас.' }],
    male: [{ id: 'bg-male-1', apiId: 'Puck', name: 'Александър (Aleksandar)', description: 'Младежки и енергичен мъжки глас.' }]
  },
  ca: {
    female: [{ id: 'ca-female-1', apiId: 'Kore', name: 'Júlia', description: 'Veu femenina estàndard i clara.' }],
    male: [{ id: 'ca-male-1', apiId: 'Puck', name: 'Marc', description: 'Veu masculina jove i energètica.' }]
  },
  hr: {
    female: [{ id: 'hr-female-1', apiId: 'Kore', name: 'Mia', description: 'Standardni, jasan ženski glas.' }],
    male: [{ id: 'hr-male-1', apiId: 'Puck', name: 'Luka', description: 'Mladenački i energičan muški glas.' }]
  },
  et: {
    female: [{ id: 'et-female-1', apiId: 'Kore', name: 'Mia', description: 'Standardne, selge naise hääl.' }],
    male: [{ id: 'et-male-1', apiId: 'Puck', name: 'Robin', description: 'Nooruslik ja energiline mehe hääl.' }]
  },
  gl: {
    female: [{ id: 'gl-female-1', apiId: 'Kore', name: 'Sofía', description: 'Unha voz feminina estándar e clara.' }],
    male: [{ id: 'gl-male-1', apiId: 'Puck', name: 'Mateo', description: 'Unha voz masculina xuvenil e enérxica.' }]
  },
  is: {
    female: [{ id: 'is-female-1', apiId: 'Kore', name: 'Embla', description: 'Stöðluð, skýr kvenrödd.' }],
    male: [{ id: 'is-male-1', apiId: 'Puck', name: 'Aron', description: 'Ungleg og kraftmikil karlmannsrödd.' }]
  },
  lt: {
    female: [{ id: 'lt-female-1', apiId: 'Kore', name: 'Emilija', description: 'Standartinis, aiškus moteriškas balsas.' }],
    male: [{ id: 'lt-male-1', apiId: 'Puck', name: 'Lukas', description: 'Jaunatviškas ir energingas vyriškas balsas.' }]
  },
  lv: {
    female: [{ id: 'lv-female-1', apiId: 'Kore', name: 'Sofija', description: 'Standarta, skaidra sieviešu balss.' }],
    male: [{ id: 'lv-male-1', apiId: 'Puck', name: 'Roberts', description: 'Jaunīga un enerģiska vīriešu balss.' }]
  },
  mk: {
    female: [{ id: 'mk-female-1', apiId: 'Kore', name: 'Јана (Jana)', description: 'Стандарден, јасен женски глас.' }],
    male: [{ id: 'mk-male-1', apiId: 'Puck', name: 'Лука (Luka)', description: 'Младешки и енергичен машки глас.' }]
  },
  sk: {
    female: [{ id: 'sk-female-1', apiId: 'Kore', name: 'Sofia', description: 'Štandardný, čistý ženský hlas.' }],
    male: [{ id: 'sk-male-1', apiId: 'Puck', name: 'Jakub', description: 'Mladý a energický mužský hlas.' }]
  },
  sl: {
    female: [{ id: 'sl-female-1', apiId: 'Kore', name: 'Ema', description: 'Standarden, jasen ženski glas.' }],
    male: [{ id: 'sl-male-1', apiId: 'Puck', name: 'Luka', description: 'Mladosten in energičen moški glas.' }]
  },
  sr: {
    female: [{ id: 'sr-female-1', apiId: 'Kore', name: 'Софија (Sofija)', description: 'Стандардан, јасан женски глас.' }],
    male: [{ id: 'sr-male-1', apiId: 'Puck', name: 'Лука (Luka)', description: 'Младалачки и енергичан мушки глас.' }]
  },
  sw: {
    female: [{ id: 'sw-female-1', apiId: 'Kore', name: 'Asha', description: 'Sauti ya kawaida na wazi ya kike.' }],
    male: [{ id: 'sw-male-1', apiId: 'Puck', name: 'Juma', description: 'Sauti ya kiume ya ujana na nguvu.' }]
  },
  ur: {
    female: [{ id: 'ur-female-1', apiId: 'Kore', name: 'فاطمہ (Fatima)', description: 'ایک معیاری، واضح زنانہ آواز۔' }],
    male: [{ id: 'ur-male-1', apiId: 'Puck', name: 'علی (Ali)', description: 'ایک جوان اور توانا مردانہ آواز۔' }]
  },
  gu: {
    female: [{ id: 'gu-female-1', apiId: 'Kore', name: 'આરાધ્યા (Aaradhya)', description: 'એક પ્રમાણભૂત, સ્પષ્ટ સ્ત્રી અવાજ.' }],
    male: [{ id: 'gu-male-1', apiId: 'Puck', name: 'આરવ (Aarav)', description: 'એક યુવાન અને મહેનતુ પુરુષ અવાજ.' }]
  },
  kn: {
    female: [{ id: 'kn-female-1', apiId: 'Kore', name: 'ಸಾನ್ವಿ (Saanvi)', description: 'ಒಂದು ಗುಣಮಟ್ಟದ, ಸ್ಪಷ್ಟವಾದ ಸ್ತ್ರೀ ಧ್ವನಿ.' }],
    male: [{ id: 'kn-male-1', apiId: 'Puck', name: 'ಆರವ್ (Aarav)', description: 'ಒಂದು ಯುವ ಮತ್ತು ಶಕ್ತಿಯುತ ಪುರುಷ ಧ್ವನಿ.' }]
  },
  ml: {
    female: [{ id: 'ml-female-1', apiId: 'Kore', name: 'ഇഷ (Isha)', description: 'ഒരു സാധാരണ, വ്യക്തമായ സ്ത്രീ ശബ്ദം.' }],
    male: [{ id: 'ml-male-1', apiId: 'Puck', name: 'ആരവ് (Aarav)', description: 'ചെറുപ്പവും ഊർജ്ജസ്വലവുമായ പുരുഷ ശബ്ദം.' }]
  },
  mr: {
    female: [{ id: 'mr-female-1', apiId: 'Kore', name: 'सान्वी (Saanvi)', description: 'एक मानक, स्पष्ट स्त्री आवाज.' }],
    male: [{ id: 'mr-male-1', apiId: 'Puck', name: 'आरव (Aarav)', description: 'एक तरुण आणि उत्साही पुरुष आवाज.' }]
  },
  ta: {
    female: [{ id: 'ta-female-1', apiId: 'Kore', name: 'இனியா (Iniya)', description: 'ஒரு நிலையான, தெளிவான பெண் குரல்.' }],
    male: [{ id: 'ta-male-1', apiId: 'Puck', name: 'ஆரவ் (Aarav)', description: 'ஒரு இளமையான மற்றும் ஆற்றல்மிக்க ஆண் குரல்.' }]
  },
  te: {
    female: [{ id: 'te-female-1', apiId: 'Kore', name: 'సాన్వి (Saanvi)', description: 'ఒక ప్రామాణిక, స్పష్టమైన మహిళా స్వరం.' }],
    male: [{ id: 'te-male-1', apiId: 'Puck', name: 'ఆరవ్ (Aarav)', description: 'ఒక యువ మరియు శక్తివంతమైన పురుష స్వరం.' }]
  },
  jv: {
    female: [{ id: 'jv-female-1', apiId: 'Kore', name: 'Sari', description: 'Swara wadon standar lan cetha.' }],
    male: [{ id: 'jv-male-1', apiId: 'Puck', name: 'Budi', description: 'Swara lanang enom lan energik.' }]
  }
};

const BANNED_WORDS = ["example_banned_word", "profanity"];
const TOKEN_PER_CHAR = 1;
const PRICE_PER_1K_TOKENS = 0.000015;

const SCENARIOS = [
    { name: "Kịch bản bán hàng", text: "Chỉ trong 30 giây, bạn sẽ hiểu tại sao sản phẩm này thay đổi cuộc sống của bạn. Hãy tưởng tượng một buổi sáng thức dậy tràn đầy năng lượng..." },
    { name: "Bản tin nhanh", text: "Bản tin AI hôm nay: Google vừa ra mắt mô hình mới... Đây là những gì bạn cần biết trong 60 giây tới." },
    { name: "Review phim", text: "Bộ phim bom tấn mới khiến khán giả đứng ngồi không yên. Ngay từ cảnh mở đầu, không khí hồi hộp đã bao trùm..." },
    { name: "Kể chuyện", text: "Ngày xửa ngày xưa, ở một vương quốc công nghệ, có một chú robot nhỏ bé mang trong mình ước mơ thay đổi thế giới..." },
    { name: "Hịch Tướng Sĩ (Hùng tráng)", text: "Ta thường nghe: Kỷ Tín đem mình chết thay, cứu thoát cho Cao Đế; Do Vu chìa lưng chịu giáo, che chở cho Chiêu Vương. Dự Nhượng nuốt than, báo thù cho chủ..." },
];

// --- UTILS (Audio Processing) ---
function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function createWavBlob(base64Audio: string): Blob {
  const pcmData = decode(base64Audio);
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);

  const headerLength = 44;
  const buffer = new ArrayBuffer(headerLength + pcmData.length);
  const view = new DataView(buffer);

  // RIFF identifier
  writeString(view, 0, 'RIFF');
  // RIFF chunk size
  view.setUint32(4, 36 + pcmData.length, true);
  // RIFF type
  writeString(view, 8, 'WAVE');
  // format chunk identifier
  writeString(view, 12, 'fmt ');
  // format chunk length
  view.setUint32(16, 16, true);
  // sample format (raw)
  view.setUint16(20, 1, true);
  // channel count
  view.setUint16(22, numChannels, true);
  // sample rate
  view.setUint32(24, sampleRate, true);
  // byte rate (sample rate * block align)
  view.setUint32(28, byteRate, true);
  // block align (channel count * bytes per sample)
  view.setUint16(32, blockAlign, true);
  // bits per sample
  view.setUint16(34, bitsPerSample, true);
  // data chunk identifier
  writeString(view, 36, 'data');
  // data chunk length
  view.setUint32(40, pcmData.length, true);

  // Write PCM data
  const pcm = new Uint8Array(pcmData);
  const data = new Uint8Array(view.buffer, headerLength);
  data.set(pcm);

  return new Blob([view], { type: 'audio/wav' });
}

// --- SERVICE (Gemini API) ---

async function generateSpeech({ text, voiceId, speed, pitch, isSSML, apiKey }: GenerateSpeechParams): Promise<string> {
  // Use safe access to process.env in case it's not defined in browser environment
  // Priority: User Input Key -> Environment Variable Key
  const token = apiKey || ((typeof process !== 'undefined' && process.env) ? process.env.API_KEY : '');
  
  if (!token) {
    throw new Error("Vui lòng nhập Gemini API Key để tiếp tục.");
  }

  const ai = new GoogleGenAI({ apiKey: token });
  
  let promptText = text;

  if (!isSSML) {
    const sanitizedText = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    promptText = `<speak><prosody rate="${speed.toFixed(2)}" pitch="${pitch}st">${sanitizedText}</prosody></speak>`;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: promptText }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceId },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      throw new Error("No audio data received from the API.");
    }

    return base64Audio;
  } catch (error) {
    console.error("Error generating speech with Gemini API:", error);
    throw new Error("Failed to generate speech. Please check your API Key and quota.");
  }
}

// --- UI COMPONENTS ---

const Label: React.FC<{ children: React.ReactNode; htmlFor?: string; className?: string }> = ({ children, htmlFor, className }) => (
  <label htmlFor={htmlFor} className={`block text-sm font-medium text-gray-300 mb-1 ${className || ''}`}>{children}</label>
);

const Field: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="mb-4">{children}</div>
);

const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = (props) => (
  <select
    {...props}
    className={
      "w-full rounded-md border border-gray-700 bg-gray-800 p-2 text-sm text-gray-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 " +
      (props.className ?? "")
    }
  />
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

const Button: React.FC<ButtonProps> = ({ loading, ...rest }) => (
  <button
    {...rest}
    className={
      "inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold shadow-sm transition-all active:scale-[.98] disabled:opacity-50 " +
      "bg-teal-600 text-white hover:bg-teal-700 disabled:bg-teal-800 " +
      (rest.className ?? "")
    }
  >
    {loading ? (
      <>
        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        Đang tạo...
      </>
    ) : rest.children}
  </button>
);

interface CardProps {
  children: React.ReactNode;
  title?: string;
  desc?: string;
}

const Card: React.FC<CardProps> = ({ children, title, desc }) => (
  <div className="rounded-xl border border-gray-800 bg-gray-900 p-4 shadow-sm h-full flex flex-col">
    {title && (
      <div className="mb-3">
        <h3 className="text-base font-semibold text-gray-100">{title}</h3>
        {desc && <p className="text-xs text-gray-400">{desc}</p>}
      </div>
    )}
    <div className="flex-grow">{children}</div>
  </div>
);

// --- MAIN APP COMPONENT ---

function App() {
  const [apiKey, setApiKey] = useState('');
  const [text, setText] = useState("");
  const [language, setLanguage] = useState('vi');
  const [voiceId, setVoiceId] = useState<string>(VOICES_BY_LANGUAGE['vi'].female[0].id);
  const [speed, setSpeed] = useState(1.0);
  const [pitch, setPitch] = useState(0);
  const [isSSML, setIsSSML] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const charCount = text.length;
  const estTokens = useMemo(() => charCount * TOKEN_PER_CHAR, [charCount]);
  const estCost = useMemo(() => (estTokens / 1000) * PRICE_PER_1K_TOKENS, [estTokens]);

  const violations = useMemo(() => {
    const lowerText = text.toLowerCase();
    return BANNED_WORDS.filter(word => lowerText.includes(word));
  }, [text]);

  // SAFE GUARD: Ensure language is valid, default to 'vi' if something is wrong
  const safeLanguage = VOICES_BY_LANGUAGE[language] ? language : 'vi';

  // FIX: Added safe fallback to prevent crash when switching languages
  const selectedVoice = useMemo<Voice | undefined>(() => {
    // Access voices using the safe language key
    const currentLangVoices = VOICES_BY_LANGUAGE[safeLanguage];
    if (!currentLangVoices) return undefined; // Should not happen with safeLanguage

    const allVoices = [
      ...currentLangVoices.female, 
      ...currentLangVoices.male
    ];
    // Attempt to find the voice, or fall back to the first available voice for this language
    return allVoices.find(v => v.id === voiceId) || allVoices[0];
  }, [voiceId, safeLanguage]);

  const handleSynthesize = useCallback(async () => {
    if (!text.trim()) {
      setError("Please enter some text to synthesize.");
      return;
    }
    if (violations.length > 0) {
      setError(`Content contains banned words: ${violations.join(", ")}`);
      return;
    }
    
    // Safety check
    if (!selectedVoice) {
      setError("Please select a valid voice.");
      return;
    }

    setError(null);
    setLoading(true);
    setAudioUrl(null);

    try {
      const base64Audio = await generateSpeech({
        text,
        voiceId: selectedVoice.apiId,
        speed: speed,
        pitch: pitch,
        isSSML,
        apiKey: apiKey // Pass user provided API Key
      });
      const wavBlob = createWavBlob(base64Audio);
      const url = URL.createObjectURL(wavBlob);
      setAudioUrl(url);

      setTimeout(() => {
        audioRef.current?.play().catch(console.error);
      }, 100);

    } catch (e: any) {
      console.error(e);
      setError(e.message || "An error occurred while generating speech.");
    } finally {
      setLoading(false);
    }
  }, [text, selectedVoice, speed, pitch, isSSML, violations, apiKey]);
  
  const handleDownload = useCallback(() => {
    if (!audioUrl) return;
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = `tts_${voiceId}_${new Date().toISOString().replace(/[:.]/g, '-')}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [audioUrl, voiceId]);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value;
    // Check if valid lang
    if (!VOICES_BY_LANGUAGE[newLang]) return;

    setLanguage(newLang);
    const newLangVoices = VOICES_BY_LANGUAGE[newLang];
    // Default to female first, then male
    const firstVoice = newLangVoices.female[0] || newLangVoices.male[0];
    if(firstVoice) {
      setVoiceId(firstVoice.id);
    }
  };

  const currentVoices = VOICES_BY_LANGUAGE[safeLanguage];
  const maleVoices = currentVoices?.male || [];
  const femaleVoices = currentVoices?.female || [];

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-4 font-sans text-gray-200">
      <header className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-teal-400 sm:text-4xl">AI Voice Studio</h1>
        <p className="mt-2 text-sm text-gray-400">Powered by Google Gemini. Generate high-quality speech with SSML support.</p>
      </header>

      {/* COMPACT API KEY SECTION */}
      <div className="mx-auto max-w-3xl"> 
          <div className="rounded-lg border border-gray-800 bg-gray-900 px-4 py-3 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
             <div className="flex items-center gap-2 min-w-0 flex-1 w-full">
                <label htmlFor="api-key" className="text-sm font-medium text-gray-300 whitespace-nowrap">API Key:</label>
                <input
                    id="api-key"
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Dán Gemini API Key của bạn vào đây..."
                    className="flex-1 min-w-0 rounded-md border border-gray-700 bg-gray-950 px-3 py-1.5 text-sm text-gray-100 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 placeholder-gray-600"
                />
             </div>
             <div className="text-xs text-gray-500 whitespace-nowrap">
                Chưa có Key? <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-teal-400 hover:text-teal-300 hover:underline">Lấy miễn phí tại đây</a>
             </div>
          </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card title="Settings" desc="Choose a language, voice, and parameters">
          <Field>
            <Label htmlFor="lang-select">Ngôn ngữ (Language)</Label>
            <Select id="lang-select" value={language} onChange={handleLanguageChange}>
              {Object.keys(VOICES_BY_LANGUAGE).map(lang => (
                 <option key={lang} value={lang}>
                   {LANGUAGE_NAMES[lang] || lang.toUpperCase()}
                 </option>
              ))}
            </Select>
          </Field>
          
          <Field>
            <Label htmlFor="voice-select">Giọng đọc (Voice)</Label>
            <Select
              id="voice-select"
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
            >
              {femaleVoices.length > 0 && (
                <optgroup label="Giọng nữ">
                  {femaleVoices.map((voice) => (
                    <option key={voice.id} value={voice.id}>
                      {voice.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {maleVoices.length > 0 && (
                <optgroup label="Giọng nam">
                  {maleVoices.map((voice) => (
                    <option key={voice.id} value={voice.id}>
                      {voice.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </Select>
            {selectedVoice && (
              <p className="mt-2 text-xs text-gray-500">
                {selectedVoice.description}
              </p>
            )}
          </Field>

          <Field>
            <Label htmlFor="speed-range">Tốc độ (Speed): {speed.toFixed(2)}x</Label>
            <input id="speed-range" type="range" min={0.5} max={2} step={0.01} value={speed} onChange={e => setSpeed(parseFloat(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-teal-600" disabled={isSSML}/>
          </Field>
          <Field>
            <Label htmlFor="pitch-range">Cao độ (Pitch): {pitch} semitones</Label>
            <input id="pitch-range" type="range" min={-20} max={20} step={0.1} value={pitch} onChange={e => setPitch(parseFloat(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-teal-600" disabled={isSSML}/>
          </Field>
          <div className="flex items-center gap-2 mt-4">
            <input id="ssml-checkbox" type="checkbox" checked={isSSML} onChange={e => setIsSSML(e.target.checked)} className="h-4 w-4 rounded border-gray-600 bg-gray-700 text-teal-600 focus:ring-teal-500"/>
            <label htmlFor="ssml-checkbox" className="text-sm font-medium text-gray-300">Enable SSML</label>
          </div>
           {isSSML && <p className="mt-1 text-xs text-teal-400">Speed and Pitch controls are disabled when SSML is active.</p>}
        </Card>

        <Card title="Content" desc="Enter plain text or SSML">
          <textarea
            className="h-64 w-full resize-none rounded-lg border border-gray-700 bg-gray-800 p-3 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
            placeholder={isSSML ? '<speak>Hello <emphasis>world</emphasis>!</speak>' : "Enter text to synthesize into speech..."}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
            <span>Characters: {charCount.toLocaleString()}</span>
            <span>Est. Cost: ~${estCost.toFixed(6)}</span>
          </div>
          {violations.length > 0 && (
            <p className="mt-2 text-xs text-red-400 font-medium">Warning: Banned words detected - {violations.join(", ")}</p>
          )}
        </Card>

        <Card title="Result & Controls" desc="Listen and download your audio">
          <div className="flex gap-2">
            <Button onClick={handleSynthesize} disabled={loading || !text.trim()} loading={loading}>Tạo Giọng Đọc</Button>
            <Button onClick={handleDownload} disabled={!audioUrl} className="bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800">Download WAV</Button>
          </div>
          {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
          <div className="mt-4">
            <audio ref={audioRef} src={audioUrl ?? undefined} controls className="w-full block" />
          </div>
          <div className="mt-4 p-3 bg-gray-800 rounded-lg text-xs text-gray-300">
            <p className="font-semibold mb-1 text-gray-200">SSML Tips:</p>
            <code className="block whitespace-pre-wrap">{`<break time="500ms"/>`}</code>
            <code className="block whitespace-pre-wrap">{`<emphasis>text</emphasis>`}</code>
            <code className="block whitespace-pre-wrap">{`<prosody rate="fast" pitch="+2st">text</prosody>`}</code>
          </div>
        </Card>
      </div>

      <Card title="Kịch bản nhanh (Quick Scenarios)">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-4">
          {SCENARIOS.map((p) => (
            <button
              key={p.name}
              onClick={() => setText(p.text)}
              className="rounded-lg border border-gray-700 p-3 text-left text-sm transition hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <div className="font-medium text-gray-200">{p.name}</div>
              <div className="text-gray-400 line-clamp-3">{p.text}</div>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}

// Mount the app
const rootElement = document.getElementById('root');
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<App />);
} else {
  console.error("Root element not found");
}