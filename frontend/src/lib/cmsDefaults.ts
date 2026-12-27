// src/lib/cmsDefaults.ts
// Unified Page Definitions & Default CMS Data for Admin Studio and Public Website

export interface FieldDef {
  l: string;
  v: string;
  am?: string;
  img?: boolean;
  accept?: string;
  a?: boolean;
  sel?: string[];
  type?: string;
  i?: number;
}

export interface SubTableDef {
  l: string;
  cols: string[];
  items: string[][];
  max?: number;
}

export interface HeroSlideConfig {
  src: string;
  alt: string;
  position?: string;
}

export interface HeroMediaConfig {
  bgType: 'images' | 'video';
  intervalSeconds: number;
  slides: HeroSlideConfig[];
  videoUrl: string;
  videoPoster: string;
}

export interface AbunePhotoItem {
  src: string;
  caption: string;
  year?: string;
  description?: string;
}

export interface AbuneVideoItem {
  url: string;
  title: string;
  description?: string;
  poster?: string;
  duration?: string;
}

export interface AbuneMediaConfig {
  photos: AbunePhotoItem[];
  videos: AbuneVideoItem[];
}

export interface SectionDef {
  id: string;
  n: string;
  k: 'text' | 'list' | 'auto' | 'module' | 'gallery' | 'heroMedia' | 'abuneMedia';
  why?: string;
  vis?: boolean;
  nohide?: boolean;
  mv?: boolean;
  open?: boolean;
  f?: FieldDef[];
  intro?: FieldDef[];
  cols?: string[];
  items?: string[][];
  max?: number;
  sub?: SubTableDef;
  extra?: FieldDef[];
  info?: string;
  heroMedia?: HeroMediaConfig;
  abuneMedia?: AbuneMediaConfig;
  mod?: {
    cols: string[];
    rows: string[][];
    form: FieldDef[];
  };
}

export interface PageDef {
  n: string;
  lock?: number;
  sup?: number;
  secs?: SectionDef[];
}

export const SV = ['Draft', 'Published', 'Unpublished'];

export const INITIAL_HERO_MEDIA: HeroMediaConfig = {
  bgType: 'images',
  intervalSeconds: 6,
  slides: [
    {
      src: '/images/hero/hero-1.jpg',
      alt: 'Ethiopian Orthodox Church candlelit service',
      position: 'center 35%',
    },
    {
      src: '/images/hero/hero-2.jpg',
      alt: 'Ethiopian Orthodox Church celebration',
      position: 'center 40%',
    },
  ],
  videoUrl: '',
  videoPoster: '/images/hero/hero-1.jpg',
};

export const INITIAL_ABUNE_MEDIA: AbuneMediaConfig = {
  photos: [
    {
      src: '/images/abune-diskoros-portrait.png',
      caption: 'His Grace Abune Diskoros',
      year: '1930 – 2008',
      description: 'Archival portrait honoring His Grace’s lifelong devotion to the Ethiopian Orthodox Tewahedo Church.',
    },
    {
      src: '/images/abune-dioskoros.png',
      caption: 'Pastoral Heritage & Blessing',
      year: 'Sacred Legacy',
      description: 'Remembered for humility, wise counsel, and tireless care for parishes and Sunday school youth.',
    },
    {
      src: '/images/gallery/gallery-worship-1.jpg',
      caption: 'Sacred Scripture & Liturgical Prayer',
      year: 'Gospel Ministry',
      description: 'The foundation of Abune Diskoros’s preaching: keeping the living Word of God at the heart of church life.',
    },
    {
      src: '/images/gallery/gallery-celebration-1.jpg',
      caption: 'Feast Day Celebration & Clergy Procession',
      year: 'Community Worship',
      description: 'Generations gathered together in reverence, sacred song, and apostolic fellowship.',
    },
  ],
  videos: [],
};

export const INITIAL_PAGES_DATA: Record<string, PageDef> = {
  home: {
    n: 'Home',
    secs: [
      {
        id: 'hero_bg',
        n: 'Hero background (Video or Multiple Images)',
        k: 'heroMedia',
        why: 'Choose a looping video or a slideshow of multiple changing images behind the hero',
        nohide: true,
        open: true,
        heroMedia: INITIAL_HERO_MEDIA,
      },
      {
        id: 'h',
        n: 'Hero text & buttons',
        k: 'text',
        why: 'Headline, subtitle, description, and the two call-to-action buttons',
        nohide: true,
        open: true,
        f: [
          { l: 'Heading line 1', v: 'Faith. Culture.', am: 'እምነት። ባህል።' },
          { l: 'Heading line 2 (gold)', v: 'Community.', am: 'ሕብረት።' },
          { l: 'Subtitle', v: 'Abune Media · Sunday School Platform', am: 'አቡነ ሚዲያ · የሰንበት ትምህርት ቤት' },
          {
            l: 'Description',
            v: 'A digital platform dedicated to sharing the teachings, spirituality, and rich heritage of the Ethiopian Orthodox Tewahedo Church.',
            am: 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ እምነት፣ ሥርዓትና ትውፊት ማስተማሪያ ይፋዊ የሰንበት ትምህርት ቤት መድረክ።',
            a: true,
          },
          { l: 'Primary button label', v: 'Explore Our Content', am: 'ትምህርቶችን ይመልከቱ' },
          { l: 'Primary button link', v: '/teachings' },
          { l: 'Secondary button label', v: 'View Schedule', am: 'መርሐ ግብር ይመልከቱ' },
          { l: 'Secondary button link', v: '/schedule' },
        ],
      },
      {
        id: 'ns',
        n: 'Next session floating card',
        k: 'text',
        why: 'The gold-bordered card overlapping the bottom of the hero',
        mv: true,
        f: [
          { l: 'Small label', v: 'Next session', am: 'ቀጣይ መርሐ ግብር' },
          { l: 'Fallback title', v: 'Sunday School Session', am: 'የሰንበት ት/ቤት ጉባኤ' },
          { l: 'Fallback schedule', v: 'Meskerem 27 • 8:00 AM • Main hall', am: 'መስከረም 27 • 2:00 ሰዓት • ዋናው አዳራሽ' },
          { l: 'Button label', v: 'Learn more', am: 'ዝርዝሩን ይመልከቱ' },
          { l: 'Button link', v: '/schedule' },
        ],
      },
      {
        id: 'ev',
        n: 'Upcoming events section',
        k: 'text',
        why: 'Heading above the live events grid (items sync from Events)',
        mv: true,
        f: [
          { l: 'Eyebrow', v: 'Church Calendar', am: 'የቤተክርስቲያን መርሐ ግብር' },
          { l: 'Heading', v: 'Upcoming events', am: 'የሚመጡ መርሐ ግብሮች' },
          { l: 'Right note', v: 'Join us for worship, learning and fellowship.', am: 'በአምልኮ፣ በትምህርትና በሕብረት ያሳልፉ።' },
        ],
      },
      {
        id: 'tc',
        n: 'Teachings showcase (“Faith made practical”)',
        k: 'text',
        why: 'Split photo, heading, description, checklist, and button',
        mv: true,
        f: [
          { l: 'Eyebrow', v: 'Teachings', am: 'ትምህርተ ሃይማኖት' },
          { l: 'Heading', v: 'Faith made practical', am: 'እምነት በተግባር' },
          {
            l: 'Lead paragraph',
            v: 'Sunday school lessons and spiritual teachings, designed to help each person grow in the Ethiopian Orthodox faith.',
            am: 'የሰንበት ትምህርት ቤት ትምህርቶችና መንፈሳዊ ጉባኤያት፣ እያንዳንዱ ምእመን በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ እምነቱ እንዲያድግ የተዘጋጀ።',
            a: true,
          },
          {
            l: 'Body paragraph',
            v: "From children's catechism to adult Bible study, every lesson is rooted in Scripture, the teachings of the Church Fathers, and the living tradition of the Tewahedo Church. Our teachers guide each learner patiently, so faith becomes part of everyday life at home, at church and in the community.",
            am: 'ከሕፃናት ትምህርተ ሃይማኖት እስከ አዋቂዎች የመጽሐፍ ቅዱስ ጥናት፣ እያንዳንዱ ትምህርት በቅዱሳት መጻሕፍት፣ በቅዱሳን አባቶች ትምህርትና በተዋሕዶ ቤተክርስቲያን ሕያው ትውፊት ላይ የተመሠረተ ነው።',
            a: true,
          },
          { l: 'Section photo', v: '/images/teaching.jpg', img: true, accept: 'image/*' },
          { l: 'Photo caption', v: 'Learn the faith, live the faith', am: 'ሃይማኖትን መማር፣ በሃይማኖት መኖር' },
          { l: 'Button label', v: 'Discover teachings', am: 'ትምህርቶችን ያስሱ' },
          { l: 'Button link', v: '/teachings' },
        ],
        sub: {
          l: 'Checklist points',
          cols: ['English text', 'Amharic text'],
          items: [
            ['Lessons for children, youth and adults', 'ለሕፃናት፣ ለወጣቶችና ለአዋቂዎች የተዘጋጁ ትምህርቶች'],
            ['Rooted in Scripture and the Church Fathers', 'በቅዱሳት መጻሕፍትና በአበው ትምህርት ላይ የተመሠረተ'],
            ['Led by experienced Sunday school teachers', 'በሰንበት ትምህርት ቤት ልምድ ባላቸው መምህራን የሚመራ'],
            ['Video, audio and study notes to learn at your own pace', 'በራስዎ ፍጥነት ለመማር ቪዲዮ፣ ኦዲዮ እና የጥናት ማስታወሻዎች'],
          ],
        },
      },
      {
        id: 'gl',
        n: 'Gallery section',
        k: 'text',
        why: 'Heading and subtitle above the homepage photo grid',
        mv: true,
        f: [
          { l: 'Heading', v: 'Gallery.', am: 'ማዕከለ ስዕል.' },
          {
            l: 'Subtitle',
            v: 'Sacred moments from our church, Sunday school and community, selected by our media team.',
            am: 'ከቤተክርስቲያናችን፣ ከሰንበት ትምህርት ቤታችን እና ከማህበረሰባችን የተመረጡ ቅዱሳት ጊዜያት።',
            a: true,
          },
          { l: 'Link label', v: 'View all photos →', am: 'ሁሉንም ፎቶዎች ይመልከቱ →' },
        ],
      },
      {
        id: 'nw',
        n: 'Latest announcements section',
        k: 'text',
        why: 'Heading above the homepage announcements layout',
        mv: true,
        f: [
          { l: 'Eyebrow', v: 'News & Events', am: 'ዜናና መርሐ ግብሮች' },
          { l: 'Heading', v: 'Latest Announcements', am: 'ወቅታዊ ማስታወቂያዎች' },
          { l: 'See all label', v: 'See all announcements', am: 'ሁሉንም ማስታወቂያዎች ይመልከቱ' },
        ],
      },
      {
        id: 'gv',
        n: 'Tithes, Gifts & Offerings',
        k: 'text',
        why: 'Giving section text and bank transfer accounts',
        mv: true,
        f: [
          { l: 'Eyebrow', v: 'Local Giving & Donations', am: 'የአገር ውስጥ ስጦታዎችና ምጽዋት' },
          { l: 'Heading', v: 'For your tithes, gifts and offerings...', am: 'ለአሥራት፣ ለስጦታና ለምጽዋት...' },
          {
            l: 'Subtitle',
            v: 'Transfer your tithes, offerings, and donations directly through any of our verified Ethiopian bank accounts below.',
            am: 'አሥራት፣ ስጦታና ምጽዋትዎን ከዚህ በታች በተዘረዘሩት የታመኑ የኢትዮጵያ ባንኮች የሒሳብ ቁጥሮች በቀጥታ ማስተላለፍ ይችላሉ።',
            a: true,
          },
        ],
      },
      {
        id: 'cta',
        n: 'Closing CTA banner',
        k: 'text',
        why: 'Bottom parchment banner before the footer',
        mv: true,
        f: [
          { l: 'Amharic calligraphy', v: 'ጥበብ ለጉዞዎ' },
          { l: 'Heading', v: 'Faith • Culture • Community' },
          {
            l: 'Text',
            v: 'Our mission is to share the teachings and heritage of the Church with every generation.',
            am: 'የቤተክርስቲያኗን ትምህርት፣ ሥርዓትና ቅርስ ለቀጣዩ ትውልድ ማስተላለፍ የሁላችንም ተልእኮ ነው።',
            a: true,
          },
          { l: 'Button 1', v: 'Start learning', am: 'ትምህርት ጀምር' },
          { l: 'Button 1 link', v: '/teachings' },
          { l: 'Button 2', v: 'Contact us', am: 'ያግኙን' },
          { l: 'Button 2 link', v: '/contact' },
        ],
      },
    ],
  },
  about: {
    n: 'About',
    secs: [
      {
        id: 'h',
        n: 'Hero (title, tagline & photo)',
        k: 'text',
        why: 'Top banner of the About page',
        nohide: true,
        f: [
          { l: 'Eyebrow pill', v: 'Our Faith · Our Mission · Our Community', am: 'የእምነትና የአገልግሎት ማዕከል' },
          { l: 'Title', v: 'About Us', am: 'ስለ እኛ' },
          { l: 'Tagline', v: 'A sanctuary of prayer, spiritual growth, and enduring heritage.', am: 'እምነታችን። ተልእኳችን። ማኅበረሰባችን።' },
          {
            l: 'Intro paragraph',
            v: 'Dedicated to preserving the sacred traditions of the Ethiopian Orthodox Tewahedo Church, uplifting families, and nurturing generations in living faith, wisdom, and fellowship.',
            am: 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያንን ቅዱስ ትውፊትና እምነት በመጠበቅ፣ ምእመናንንና ወጣቶችን በወንጌል እውነትና በክርስቲያናዊ ፍቅር የምናገለግል ማኅበረሰብ ነን።',
            a: true,
          },
          { l: 'Church hero photo', v: '/images/about-church.jpg', img: true, accept: 'image/*' },
          { l: 'Badge heading', v: 'Debre Dioskoros', am: 'ደብረ ዲዮስቆሮስ' },
          { l: 'Badge caption', v: 'Addis Ababa, Ethiopia', am: 'አዲስ አበባ፣ ኢትዮጵያ' },
        ],
      },
      {
        id: 'hs',
        n: 'Hero statistics',
        k: 'list',
        why: 'The 3 numbers beside the title',
        cols: ['Label', 'Value'],
        items: [
          ['Serving Since', '1998'],
          ['Sunday Students', '200+'],
          ['Active Ministries', '4'],
        ],
        max: 4,
      },
      {
        id: 'lg',
        n: 'The Legacy of Abune Diskoros',
        k: 'text',
        why: 'Photo, years, story and 3 pillars',
        mv: true,
        open: true,
        f: [
          { l: 'Eyebrow', v: 'Our Sacred Legacy', am: 'ታሪካችንና ቅርሳችን' },
          { l: 'Heading', v: 'The Legacy of Abune Diskoros', am: 'የብፁዕ አቡነ ዲዮስቆሮስ መንፈሳዊ ቅርስ' },
          { l: 'Patron name', v: 'His Grace Abune Diskoros', am: 'ብፁዕ አቡነ ዲዮስቆሮስ' },
          {
            l: 'Story paragraph',
            v: 'Abune Diskoros was a visionary bishop, a man of deep faith, and a tireless servant of the Ethiopian Orthodox Tewahedo Church. He dedicated his life to spreading the Gospel, strengthening the Church, and uplifting the spiritual and societal life of the faithful.',
            am: 'ብፁዕ አቡነ ዲዮስቆሮስ ጥልቅ እምነት ያላቸው፣ ራእይ የነበራቸውና የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያንን ያለመታከት ያገለገሉ አባት ነበሩ። ሕይወታቸውን ወንጌልን ለማዳረስ፣ ቤተክርስቲያንን ለማጽናት እና የምእመናንን መንፈሳዊና ማኅበራዊ ሕይወት ከፍ ለማድረግ ሰጥተዋል።',
            a: true,
          },
          { l: 'Portrait photo', v: '/images/abune-diskoros-portrait.png', img: true, accept: 'image/*' },
          { l: 'Years caption', v: '1930 – 2008' },
          { l: 'Role caption', v: 'Shepherd & Teacher', am: 'እረኛና መምህር' },
          { l: 'Button label', v: 'Our journey', am: 'የጉዟችን ታሪክ' },
          { l: 'Motto', v: 'A timeless heritage grounded in faith', am: 'በእምነት የጸና ዘመን ተሻጋሪ ቅርስ' },
        ],
        sub: {
          l: 'Three pillars',
          cols: ['Title', 'Short text'],
          items: [
            ['Gospel', 'Spread the faith'],
            ['Church', 'Strengthened the body'],
            ['Faithful', 'Uplifted the lives'],
          ],
        },
      },
      {
        id: 'tl',
        n: 'Timeline: A Path of Faith and Service',
        k: 'list',
        why: 'Years on the dotted line. Add, remove or reorder',
        mv: true,
        intro: [
          { l: 'Eyebrow', v: 'Our Journey', am: 'የጉዞ ማኅደር' },
          { l: 'Heading', v: 'A Path of Faith and Service', am: 'የእምነትና የአገልግሎት ጎዳና' },
          {
            l: 'Intro text',
            v: 'Every milestone grew from one aim: keeping the faith alive and within reach of every member of the community.',
            am: 'እያንዳንዱ ወሳኝ ምዕራፍ የተጀመረው ከአንድ ዓላማ ነው፦ እምነት ሕያው ሆኖ ለእያንዳንዱ የማኅበረሰብ አባል ተደራሽ እንዲሆን ማድረግ።',
            a: true,
          },
        ],
        cols: ['Year', 'Title', 'Description'],
        items: [
          ['1998', 'The Beginning', 'Our ministry began, gathering the faithful in prayer and study.'],
          ['2006', 'Digital Platform', 'Teachings and study materials began reaching the community online.'],
          ['2012', 'Constant Expansion', 'Hymns, scripture study and outreach were added to our work.'],
        ],
      },
      {
        id: 'mv',
        n: 'Mission · Vision · Values',
        k: 'list',
        why: 'The three cards under “Guided by Faith, Driven by Service”',
        mv: true,
        intro: [
          { l: 'Eyebrow', v: 'Our Mission & Vision', am: 'ተልእኮና ራእይ' },
          { l: 'Heading', v: 'Guided by Faith, Driven by Service', am: 'በእምነት እየተመራን፣ በአገልግሎት እየተጋን' },
          {
            l: 'Intro text',
            v: 'We are committed to preserving and sharing the spiritual heritage of the Ethiopian Orthodox Tewahedo Church through worship, learning and care for one another.',
            am: 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያንን መንፈሳዊ ቅርስ በአምልኮ፣ በትምህርት እና እርስ በርስ በመተሳሰብ ለመጠበቅና ለማካፈል ቆርጠን ተነስተናል።',
            a: true,
          },
        ],
        cols: ['Card title', 'Text'],
        items: [
          ['Our Mission', 'To proclaim the Gospel, nurture the faithful and serve the community with love.'],
          ['Our Vision', 'A united, learned and compassionate church family, rooted in the faith of our fathers.'],
          ['Our Values', 'Faith, Community, Knowledge, Compassion, Integrity'],
        ],
        max: 3,
      },
      {
        id: 'sc',
        n: 'Scripture strip',
        k: 'text',
        mv: true,
        f: [
          { l: 'Verse', v: 'Faith, if it hath not works, is dead, being alone.', am: '«እምነት ከሥራ የተለየ ከሆነ በራሱ የሞተ ነው።»' },
          { l: 'Reference', v: 'JAMES 2:17', am: 'ያዕቆብ 2፥17' },
        ],
      },
      {
        id: 'ss',
        n: 'Sunday School Journey',
        k: 'text',
        why: 'Dark section with 3 numbers and the children quote',
        mv: true,
        f: [
          { l: 'Heading', v: 'Sunday School Journey', am: 'የሰንበት ት/ቤት ጉዞ' },
          { l: 'Subtitle', v: 'Teaching the next generation', am: 'ቀጣዩን ትውልድ ማስተማር' },
          {
            l: 'Paragraph',
            v: 'Our Sunday School gives children and young people a place to learn scripture, the hymns and the traditions of the Church, and to grow in Christian fellowship.',
            am: 'የሰንበት ትምህርት ቤታችን ለሕፃናትና ወጣቶች ቅዱሳት መጻሕፍትን፣ ያሬዳዊ ዜማዎችንና የቤተክርስቲያንን ሥርዓት የሚማሩበት እና በክርስቲያናዊ ሕብረት የሚያድጉበት ቅዱስ ስፍራ ነው።',
            a: true,
          },
          { l: 'Quote', v: 'Let the little children come to me, and do not hinder them.', am: '«ሕፃናትን ወደ እኔ ይመጡ ዘንድ ተዉአቸው አትከልክሏቸው፤»', a: true },
          { l: 'Quote reference', v: 'MARK 10:14', am: 'ማርቆስ 10፥14' },
        ],
        sub: {
          l: 'Numbers',
          cols: ['Label', 'Value'],
          items: [
            ['Students', '200+'],
            ['Teachers', '20'],
            ['Years', '15'],
          ],
        },
      },
      {
        id: 'mw',
        n: 'More Ways to Serve',
        k: 'list',
        why: '4 service cards',
        mv: true,
        intro: [
          { l: 'Eyebrow', v: 'Our Ministries', am: 'አገልግሎቶቻችን' },
          { l: 'Heading', v: 'More Ways to Serve', am: 'የተለያዩ የአገልግሎት ዘርፎች' },
          {
            l: 'Intro text',
            v: 'Through our ministries, education and community programs, there is a place for every member to grow and to give.',
            am: 'በልዩ ልዩ አገልግሎቶቻችን፣ የትምህርትና የማኅበረሰብ መርሐ ግብሮቻችን እያንዳንዱ አባል የሚያድግበትና የበረከት ተካፋይ የሚሆንበት ዕድል አለ።',
            a: true,
          },
        ],
        cols: ['Title', 'Description', 'Link'],
        items: [
          ['Worship & Spiritual Music', 'Join the choir and the ministry that leads our services.', '/mezmur'],
          ['Community Service', 'Support families in need through outreach and charity work.', '/announcements'],
          ['Cultural Heritage', 'Preserve the heritage, language and traditions of the Church.', '/teachings'],
          ['Events & Gatherings', 'Celebrate feasts, festivals and fellowship through the year.', '/events'],
        ],
        max: 6,
      },
      {
        id: 'cta',
        n: 'Closing banner',
        k: 'text',
        mv: true,
        f: [
          { l: 'Amharic calligraphy', v: 'ጥበብ ለጉዞዎ' },
          { l: 'Heading', v: 'Faith • Culture • Community' },
          { l: 'Text', v: 'Our mission is to share the teachings and heritage of the Church with every generation.', am: 'የቤተክርስቲያኗን ትምህርት፣ ሥርዓትና ቅርስ ለቀጣዩ ትውልድ ማስተላለፍ የሁላችንም ተልእኮ ነው።', a: true },
          { l: 'Button 1', v: 'Start learning', am: 'ትምህርት ጀምር' },
          { l: 'Button 1 link', v: '/teachings' },
          { l: 'Button 2', v: 'Contact us', am: 'ያግኙን' },
          { l: 'Button 2 link', v: '/contact' },
        ],
      },
    ],
  },
  'abune-diskoros': {
    n: 'Abune Diskoros Story',
    secs: [
      {
        id: 'hero',
        n: 'Tribute Header & Portrait',
        k: 'text',
        why: 'Portrait, title, years, and spiritual motto shown on the Abune Diskoros Story page',
        nohide: true,
        open: true,
        f: [
          { l: 'Eyebrow', v: 'Our Sacred Legacy', am: 'ታሪካችንና ቅርሳችን' },
          { l: 'Heading', v: 'The Legacy of Abune Diskoros', am: 'የብፁዕ አቡነ ዲዮስቆሮስ መንፈሳዊ ቅርስ' },
          { l: 'Patron name', v: 'His Grace Abune Diskoros', am: 'ብፁዕ አቡነ ዲዮስቆሮስ' },
          { l: 'Portrait photo', v: '/images/abune-diskoros-portrait.png', img: true, accept: 'image/*' },
          { l: 'Years caption', v: '1930 – 2008' },
          { l: 'Role caption', v: 'Shepherd & Teacher', am: 'እረኛና መምህር' },
          {
            l: 'Diocese & Calling',
            v: 'Ethiopian Orthodox Tewahedo Church · Spiritual Father & Educator',
            am: 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን · መንፈሳዊ አባትና መምህር',
          },
          { l: 'Motto', v: 'A timeless heritage grounded in faith', am: 'በእምነት የጸና ዘመን ተሻጋሪ ቅርስ' },
        ],
      },
      {
        id: 'story',
        n: 'Full Biography, Quote & Chapters',
        k: 'text',
        why: 'Full life story, pastoral quote, and chronological chapters opened when visitors click "Read more" on About Us',
        mv: true,
        open: true,
        f: [
          {
            l: 'Page subtitle',
            v: 'The Life, Ministry & Enduring Heritage of His Grace Abune Diskoros',
            am: 'የብፁዕ አቡነ ዲዮስቆሮስ ሕይወት፣ አገልግሎትና ዘላቂ ቅርስ',
          },
          {
            l: 'Lead summary',
            v: 'Abune Diskoros was a visionary bishop, a man of deep faith, and a tireless servant of the Ethiopian Orthodox Tewahedo Church. He dedicated his life to spreading the Gospel, strengthening the Church, and uplifting the spiritual and societal life of the faithful.',
            am: 'ብፁዕ አቡነ ዲዮስቆሮስ ጥልቅ እምነት ያላቸው፣ ራእይ የነበራቸውና የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያንን ያለመታከት ያገለገሉ አባት ነበሩ። ሕይወታቸውን ወንጌልን ለማዳረስ፣ ቤተክርስቲያንን ለማጽናት እና የምእመናንን መንፈሳዊና ማኅበራዊ ሕይወት ከፍ ለማድረግ ሰጥተዋል።',
            a: true,
          },
          {
            l: 'Full biography',
            v: 'Throughout decades of devoted service in the Ethiopian Orthodox Tewahedo Church, His Grace Abune Diskoros became a beacon of prayer, theological wisdom, and fatherly care. He mentored priests, deacons, and Sunday school youth, teaching that living faith must shine in both worship and compassionate service to one’s neighbor.\n\nHis pastoral letters and sermons called families to anchor their homes in Scripture, to guard the ancient liturgical heritage passed down by the Apostles and Church Fathers, and to raise children who love God and serve humanity with humility.',
            am: 'ብፁዕ አቡነ ዲዮስቆሮስ በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን በነበራቸው ረጅምና ትጋት የተሞላበት አገልግሎት የጸሎት፣ የመንፈሳዊ ጥበብና የአባታዊ ፍቅር ምሳሌ ነበሩ። ካህናትን፣ ዲያቆናትንና የሰንበት ትምህርት ቤት ወጣቶችን በማፍራት ሕያው እምነት በአምልኮና በሰብአዊ አገልግሎት መገለጥ እንዳለበት አስተምረዋል።\n\nበትምህርታቸውና በሐዋርያዊ ጉዟቸው ቤተሰቦች ሕይወታቸውን በቅዱሳት መጻሕፍት ላይ እንዲመሠርቱ፣ ጥንታዊውን የአበው ትውፊት እንዲጠብቁና ሕፃናት በእግዚአብሔር ፍቅር እንዲያድጉ አበረታተዋል።',
            a: true,
          },
          {
            l: 'Sacred quote',
            v: 'Walk humbly in the light of the Gospel, guard the Apostolic faith, and serve the little ones of Christ with unwavering love.',
            am: 'በወንጌል ብርሃን በትሕትና ተመላለሱ፣ ሐዋርያዊ እምነትን ጠብቁ፣ የክርስቶስንም ታናናሾች በማያቋርጥ ፍቅር አገልግሉ።',
            a: true,
          },
          {
            l: 'Quote attribution',
            v: 'Pastoral Remembrance of His Grace Abune Diskoros',
            am: 'ከብፁዕ አቡነ ዲዮስቆሮስ መንፈሳዊ መመሪያ',
          },
        ],
        sub: {
          l: 'Story chapters',
          cols: ['Period / Era', 'Chapter title', 'Chapter story'],
          items: [
            [
              'Early Years & Calling',
              'Devotion to Sacred Scripture',
              'From his youth, Abune Diskoros showed deep reverence for liturgical prayer, Ge’ez scholarship, and monastic discipline in the Ethiopian Orthodox Tewahedo tradition.',
            ],
            [
              'Episcopal Ministry',
              'Shepherding the Faithful',
              'Consecrated as a bishop, His Grace traveled tirelessly across parishes—teaching clergy and laity alike, strengthening rural churches, and advocating for unity and spiritual renewal.',
            ],
            [
              'Sunday School Vision',
              'Nurturing the Next Generation',
              'Recognizing that young people are the living future of the Church, he championed structured Sunday school education, sacred hymns (Mezmur), and accessible catechism for children and youth.',
            ],
          ],
        },
      },
      {
        id: 'media',
        n: 'Story Photos & Videos',
        k: 'abuneMedia',
        why: 'Upload multiple images and videos telling the story of Abune Diskoros',
        mv: true,
        open: true,
        abuneMedia: INITIAL_ABUNE_MEDIA,
      },
    ],
  },
  events: {
    n: 'Events',
    secs: [
      {
        id: 'h',
        n: 'Hero',
        k: 'text',
        nohide: true,
        f: [
          { l: 'Eyebrow', v: 'Church Events.' },
          { l: 'Tagline', v: 'Gather. Worship. Serve together.' },
        ],
      },
      {
        id: 'ft',
        n: 'Featured “Next gathering” card',
        k: 'text',
        why: 'The navy card at the top right',
        f: [
          { l: 'Which event?', v: 'Automatic: next upcoming', sel: ['Automatic: next upcoming', 'Pick manually: Annual Church Gathering'] },
          { l: 'Button label', v: 'View details' },
        ],
      },
      {
        id: 'cal',
        n: 'Month calendar strip',
        k: 'auto',
        info: 'Built automatically from published events. Nothing to edit.',
      },
      {
        id: 'cat',
        n: 'Event categories (filter chips)',
        k: 'list',
        why: 'Church Programs, Teaching, Community Service, Church Building, Feast Celebration',
        cols: ['Category name'],
        items: [['Church Programs'], ['Teaching'], ['Community Service'], ['Church Building'], ['Feast Celebration']],
      },
      {
        id: 'ev',
        n: 'Event list',
        k: 'module',
        why: 'Every row on the page. Order is by date',
        mod: {
          cols: ['Date', 'Title', 'Category', 'Status'],
          rows: [
            ['2026-11-05', 'Church Renovation Fundraising', 'Church Building', 'Published'],
            ['2026-11-08', 'Spiritual Growth Seminar', 'Teaching', 'Published'],
            ['2026-11-15', 'Youth Fellowship Gathering', 'Church Programs', 'Published'],
            ['2026-11-22', 'Annual Church Gathering', 'Church Programs', 'Published'],
            ['2026-11-22', 'Charity & Support Program', 'Community Service', 'Draft'],
            ['2026-11-28', 'Feast Day Liturgy & Hymns', 'Feast Celebration', 'Published'],
          ],
          form: [
            { l: 'Title', v: '', i: 1 },
            { l: 'Date', v: '', i: 0, type: 'date' },
            { l: 'Time', v: '8:00 AM – 5:00 PM' },
            { l: 'Location', v: 'St. Gabriel Church, Addis Ababa' },
            { l: 'Category', v: 'Church Programs', i: 2, sel: ['Church Programs', 'Teaching', 'Community Service', 'Church Building', 'Feast Celebration'] },
            { l: 'Description', v: '', a: true },
            { l: 'Image', v: '', img: true, accept: 'image/*' },
            { l: 'Status', v: 'Published', i: 3, sel: SV },
            { l: 'Show in “Next gathering” card', v: 'No', sel: ['No', 'Yes'] },
          ],
        },
      },
      {
        id: 'cta',
        n: '“Want to help?” banner',
        k: 'text',
        f: [
          { l: 'Heading', v: 'Want to help?' },
          { l: 'Text', v: 'Join or support an upcoming event or ministry.', a: true },
          { l: 'Button', v: 'Get involved' },
          { l: 'Button link', v: '/contact' },
        ],
      },
    ],
  },
  announcements: {
    n: 'Announcements',
    secs: [
      {
        id: 'h',
        n: 'Hero',
        k: 'text',
        nohide: true,
        f: [
          { l: 'Title', v: 'Announcements', am: 'ማስታወቂያ' },
          { l: 'Subtitle', v: 'Parish News, Liturgical Notices & Community Updates', am: 'የቤተክርስቲያን ዜናዎች፣ የቅዳሴ መረጃዎችና የማኅበረሰብ ማስታወቂያዎች' },
        ],
      },
      {
        id: 'pin',
        n: 'Pinned top 3 cards',
        k: 'text',
        why: 'The three tilted cards under the title',
        f: [
          { l: 'Card 1', v: 'Feast of the Holy Cross preparation', sel: ['Feast of the Holy Cross preparation', 'New Sunday school registration', 'Community charity and outreach'] },
          { l: 'Card 2', v: 'New Sunday school registration', sel: ['Feast of the Holy Cross preparation', 'New Sunday school registration', 'Community charity and outreach'] },
          { l: 'Card 3', v: 'Community charity and outreach', sel: ['Feast of the Holy Cross preparation', 'New Sunday school registration', 'Community charity and outreach'] },
        ],
      },
      {
        id: 'cat',
        n: 'Categories',
        k: 'list',
        cols: ['Category name'],
        items: [['Church'], ['Education'], ['Community']],
      },
      {
        id: 'an',
        n: 'Announcement list',
        k: 'module',
        why: 'The big featured item, the side items and the numbered list',
        mod: {
          cols: ['Date', 'Title', 'Category', 'Status'],
          rows: [
            ['Meskerem 17', 'Feast of the Holy Cross preparation', 'Church', 'Published'],
            ['Meskerem 11', 'New Sunday school registration', 'Education', 'Published'],
            ['Meskerem 22', 'Community charity and outreach', 'Community', 'Published'],
            ['Meskerem 21', 'Announcement title 4', 'Church', 'Draft'],
          ],
          form: [
            { l: 'Title', v: '', i: 1 },
            { l: 'Date', v: '', i: 0 },
            { l: 'Category', v: 'Church', i: 2, sel: ['Church', 'Education', 'Community'] },
            { l: 'Short summary', v: '', a: true },
            { l: 'Full text', v: '', a: true },
            { l: 'Image', v: '', img: true, accept: 'image/*' },
            { l: 'Status', v: 'Published', i: 3, sel: SV },
            { l: 'Position on page', v: 'Normal list', sel: ['Big featured item', 'Side item', 'Pinned top card', 'Normal list'] },
          ],
        },
      },
    ],
  },
  reports: {
    n: 'Reports',
    secs: [
      {
        id: 'h',
        n: 'Reports Hub hero',
        k: 'text',
        nohide: true,
        f: [
          { l: 'Eyebrow', v: 'Reports Hub' },
          { l: 'Title', v: 'Reports' },
          { l: 'Intro', v: 'Access and review various official church and administrative reports, including educational, service, and community reports.', a: true },
          { l: 'Button label', v: 'View all reports' },
          { l: 'Scripture quote', v: 'For where your treasure is, there your heart will be also.', a: true },
          { l: 'Reference', v: 'Matthew 6:21' },
        ],
      },
      {
        id: 'rl',
        n: 'Reports list',
        k: 'module',
        why: 'Rows with PDF buttons. The year filters are made automatically',
        mod: {
          cols: ['Year', 'Title', 'Access', 'Status'],
          rows: [
            ['2026', 'mariaym', 'Public', 'Published'],
            ['2025', 'Financial Management Report', 'Restricted', 'Published'],
            ['2025', 'Choirs Service Performance Report', 'Public', 'Published'],
            ['2025', 'Education Department Activity Report', 'Public', 'Published'],
            ['2024', 'Audit Financial Report', 'Restricted', 'Published'],
          ],
          form: [
            { l: 'Title', v: '', i: 1 },
            { l: 'Year / period label', v: '2026', i: 0 },
            { l: 'Short description', v: '', a: true },
            { l: 'PDF file', v: '', img: true, accept: 'application/pdf,.pdf' },
            { l: 'Who can open it?', v: 'Public', i: 2, sel: ['Public', 'Restricted'] },
            { l: 'Status', v: 'Published', i: 3, sel: SV },
          ],
        },
      },
      {
        id: 'nb',
        n: '“Need a specific report?” box',
        k: 'text',
        f: [
          { l: 'Heading', v: 'Need a specific report?' },
          { l: 'Text', v: 'If you can’t find the report you’re looking for, please contact the church administration.', a: true },
          { l: 'Button', v: 'Contact Admin' },
        ],
      },
      {
        id: 'cq',
        n: 'Closing quote',
        k: 'text',
        f: [
          { l: 'Quote', v: 'May the Lord bless all who serve His Church with a pure heart.', a: true },
          { l: 'Source', v: 'Abune Media' },
        ],
      },
    ],
  },
  mezmur: {
    n: 'Mezmur',
    secs: [
      {
        id: 'h',
        n: 'Hero',
        k: 'text',
        nohide: true,
        f: [
          { l: 'Title', v: 'Sacred Mezmur Library', am: 'ቅዱስ የመዝሙር መዝገብ' },
          { l: 'Intro', v: 'Discover Ethiopian Orthodox spiritual hymns organized by religious feast days, Gubae gatherings, and devotion to Saint Mary and Saint Tekle Haymanot.', a: true, am: 'በአክብሮት በዓላት፣ በጉባኤ መዝሙራት፣ በእመቤታችን ቅድስት ድንግል ማርያም እና በቅዱስ ተክለ ሃይማኖት መዝሙራት የተደራጁ መንፈሳዊ መዝሙራትን ያግኙ።' },
          { l: 'Button', v: 'Explore Collections', am: 'ክፍሎችን ያስሱ' },
        ],
      },
      {
        id: 'ft',
        n: 'Featured player card',
        k: 'text',
        why: 'The navy player card at the top right',
        f: [{ l: 'Which mezmur?', v: 'Automatic: latest published', sel: ['Automatic: latest published', 'Pick manually…'] }],
      },
      {
        id: 'ty',
        n: 'Types (filter chips)',
        k: 'list',
        why: 'Currently All · Track · Station · Mezmur',
        cols: ['Type name'],
        items: [['Track'], ['Station'], ['Mezmur']],
      },
      {
        id: 'ml',
        n: 'Mezmur list',
        k: 'module',
        why: 'Numbered rows with Lyrics button',
        mod: {
          cols: ['Title', 'Choir', 'Type', 'Status'],
          rows: [
            ['Holy God', 'Abune Diskoros Choir', 'Mezmur', 'Published'],
            ['Hail Mary', 'Abune Diskoros Choir', 'Mezmur', 'Published'],
            ['God Be Praised', 'Abune Diskoros Choir', 'Track', 'Published'],
            ['Come to the Wedding', 'Abune Diskoros Choir', 'Station', 'Published'],
          ],
          form: [
            { l: 'Title', v: '', i: 0 },
            { l: 'Amharic title', v: '', am: '' },
            { l: 'Choir', v: 'Abune Diskoros Choir', i: 1 },
            { l: 'Type', v: 'Mezmur', i: 2, sel: ['Track', 'Station', 'Mezmur'] },
            { l: 'Audio file', v: '', img: true, accept: 'audio/*' },
            { l: 'Lyrics (shown in the Lyrics panel)', v: '', a: true },
            { l: 'Status', v: 'Published', i: 3, sel: SV },
          ],
        },
      },
      {
        id: 'cq',
        n: 'Closing quote',
        k: 'text',
        f: [
          { l: 'Quote', v: 'Sing to the Lord a new song, for He has done marvelous things.', a: true },
          { l: 'Source', v: 'Psalm 98:1' },
        ],
      },
    ],
  },
  teachings: {
    n: 'Teachings',
    secs: [
      {
        id: 'h',
        n: 'Hero',
        k: 'text',
        nohide: true,
        f: [
          { l: 'Eyebrow', v: 'Student Resource Library · Free Parish Access', am: 'የተማሪዎች የትምህርት ማዕከል · ነፃ የደብር አገልግሎት' },
          { l: 'Title', v: 'Learning Materials', am: 'የትምህርት መጻሕፍት' },
          { l: 'Subtitle', v: 'Printable guides, video lessons & audio teachings', am: 'የሚታተሙ መመሪያዎች፣ የቪዲዮ እና የድምፅ ትምህርቶች' },
          { l: 'Intro', v: "Download structured Ge'ez and English PDF study guides, watch Sunday School video lessons, and listen to patristic audio teachings organized by curriculum track for students and families.", a: true, am: 'ለተማሪዎችና ለቤተሰቦች በሥርዓተ ትምህርት የተደራጁ የግዕዝና የእንግሊዝኛ PDF መመሪያዎችን ያውርዱ፣ የሰንበት ትምህርት ቤት ቪዲዮዎችን ይመልከቱ፣ የአበው ትምህርቶችንም በድምፅ ያዳምጡ።' },
          { l: 'Button', v: 'Browse all materials', am: 'ሁሉንም ትምህርቶች ይመልከቱ' },
        ],
      },
      {
        id: 'ft',
        n: 'Featured teaching card',
        k: 'text',
        why: 'Top-right “Latest teaching” card',
        f: [{ l: 'Which teaching?', v: 'Automatic: latest published', sel: ['Automatic: latest published', 'Pick manually: The Mystery of the Holy Trinity & Dogma'] }],
      },
      {
        id: 'ct',
        n: 'Categories (filter chips)',
        k: 'list',
        cols: ['Category name'],
        items: [['Dogma'], ['Holy Bible'], ['Church History'], ['Patristics']],
      },
      {
        id: 'tl',
        n: 'Teaching list',
        k: 'module',
        why: 'Rows with thumbnail, Watch and PDF buttons',
        mod: {
          cols: ['Title', 'Category', 'Formats', 'Status'],
          rows: [
            ['The Mystery of the Holy Trinity & Dogma', 'Dogma', 'Video · PDF', 'Published'],
            ['Spiritual Lessons from the Holy Bible', 'Holy Bible', 'PDF', 'Published'],
            ['Orthodox Church History Overview', 'Church History', 'Video', 'Published'],
            ['Faith and Salvation (Voice Sermon)', 'Dogma', 'Audio', 'Published'],
          ],
          form: [
            { l: 'Title', v: '', i: 0 },
            { l: 'Category', v: 'Dogma', i: 1, sel: ['Dogma', 'Holy Bible', 'Church History', 'Patristics'] },
            { l: 'Description', v: '', a: true },
            { l: 'Speaker / author', v: 'Abba Mikael' },
            { l: 'Duration or pages', v: '20 min' },
            { l: 'Thumbnail', v: '', img: true, accept: 'image/*' },
            { l: 'Video link or file', v: '' },
            { l: 'PDF file', v: '', img: true, accept: 'application/pdf,.pdf' },
            { l: 'Audio file', v: '', img: true, accept: 'audio/*' },
            { l: 'Status', v: 'Published', i: 3, sel: SV },
          ],
        },
      },
      {
        id: 'cq',
        n: 'Closing quote',
        k: 'text',
        f: [{ l: 'Quote', v: 'Learn the faith, live the faith.', a: true }],
      },
    ],
  },
  gallery: {
    n: 'Gallery',
    secs: [
      {
        id: 'h',
        n: 'Hero text',
        k: 'text',
        nohide: true,
        f: [
          { l: 'Title', v: 'Gallery', am: 'ማዕከለ ስዕል' },
          { l: 'Intro', v: 'Photos from worship, celebrations, services and community life.', a: true },
        ],
      },
      {
        id: 'g',
        n: 'Photos, hero collage & categories',
        k: 'gallery',
        nohide: true,
        open: true,
      },
    ],
  },
  contact: {
    n: 'Contact',
    secs: [
      {
        id: 'h',
        n: 'Hero',
        k: 'text',
        nohide: true,
        f: [
          { l: 'Eyebrow', v: 'GET IN TOUCH', am: 'አግኙን' },
          { l: 'Title', v: 'Contact', am: 'ያግኙን' },
          { l: 'Intro', v: 'Questions, prayer requests or ideas? Reach us on our channels or send a message below.', am: 'ጥያቄዎች፣ የጸሎት ጥያቄዎች ወይም አስተያየቶች አሎት? በማህበራዊ ገጾቻችን ያግኙን ወይም ከታች መልዕክት ይላኩ።', a: true },
        ],
      },
      {
        id: 'on',
        n: 'Find us online (navy card)',
        k: 'list',
        why: 'Telegram, YouTube, TikTok rows with Open buttons',
        cols: ['Name', 'Handle shown', 'Link'],
        items: [
          ['Telegram', '@abune_media', 'https://t.me/abune_media'],
          ['YouTube', 'youtube.com/@abune_media', 'https://youtube.com/@abune_media'],
          ['TikTok', '@abune_media', 'https://tiktok.com/@abune_media'],
        ],
        max: 6,
      },
      {
        id: 'fm',
        n: 'Message form',
        k: 'text',
        why: 'Heading, topic dropdown and thank-you text',
        f: [
          { l: 'Heading', v: 'Send us a message', am: 'መልዕክት ይላኩልን' },
          { l: 'Intro', v: 'Tell us how we can help. We’ll reply as soon as we can.', am: 'እንዴት ልንረዳዎ እንደምንችል ይንገሩን። በቅርቡ ምላሽ እንሰጣለን።', a: true },
          { l: 'Thank-you message', v: 'Thank you. Your message was sent.', am: 'እናመሰግናለን። መልዕክትዎ ተልኳል።', a: true },
        ],
        sub: {
          l: 'Topic dropdown options',
          cols: ['Topic'],
          items: [['General question'], ['Prayer request'], ['Volunteering']],
        },
      },
      {
        id: 'ot',
        n: 'Other ways to reach us',
        k: 'list',
        cols: ['Label', 'Text', 'Link (optional)'],
        items: [
          ['Visit', 'Addis Ababa, Abune Wereda', '#map'],
          ['Call', '+251 911 123 456', 'tel:+251911123456'],
          ['Telegram', 't.me/abune_media', 'https://t.me/abune_media'],
        ],
        max: 6,
      },
      {
        id: 'cta',
        n: '“You are always welcome” banner',
        k: 'text',
        f: [
          { l: 'Text', v: 'You are always welcome.', am: 'ሁልጊዜ እንኳን ደህና መጡ።' },
          { l: 'Subtext', v: 'Addis Ababa, Abune Wereda' },
          { l: 'Button', v: 'Get Involved', am: 'ተሳታፊ ይሁኑ' },
        ],
      },
    ],
  },
  shared: {
    n: 'Header, footer & top bar',
    sup: 1,
    secs: [
      {
        id: 'tb',
        n: 'Top notice bar',
        k: 'text',
        why: 'The thin navy strip above the header',
        f: [
          { l: 'Message', v: 'Attention: This week’s Abune Media schedule has been updated.', am: 'በዚህ ሳምንት የሚተላለፈው የአቡነ ሚዲያ መርሐ ግብር ተሻሽሏል።' },
          { l: 'Link', v: '/announcements' },
          { l: 'Link label', v: 'View Details >', am: 'ዝርዝሩን ይመልከቱ >' },
        ],
      },
      {
        id: 'hd',
        n: 'Header menu',
        k: 'list',
        why: 'Order and visibility of menu items',
        mv: true,
        cols: ['Label', 'Link'],
        items: [
          ['Home', '/'],
          ['About', '/about'],
          ['Updates', '/announcements'],
          ['Media', '/gallery'],
          ['Contact', '/contact'],
        ],
        extra: [
          { l: 'Brand name (Amharic)', v: 'አቡነ ሚዲያ' },
          { l: 'Brand tagline', v: 'ETHIOPIAN ORTHODOX' },
        ],
      },
      {
        id: 'ft',
        n: 'Footer',
        k: 'text',
        f: [
          { l: 'About text', v: 'A digital home for Sunday school teachings, spirituality and Ethiopian Orthodox heritage.', am: 'ለሰንበት ትምህርት ቤት ትምህርት፣ ለመንፈሳዊነትና ለኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቅርስ ዲጂታል ማዕከል።', a: true },
          { l: 'Tagline', v: 'Faith. Culture. Community.', am: 'እምነት። ባህል። ማህበረሰብ።' },
          { l: 'Address', v: 'Addis Ababa, Abune Wereda', am: 'አዲስ አበባ፣ አቡነ ወረዳ' },
          { l: 'Phone', v: '+251 911 123 456' },
          { l: 'Email / Telegram', v: 't.me/abune_media' },
          { l: 'Copyright line', v: '© 2017 – 2026 Abune Media. All rights reserved.' },
        ],
        sub: {
          l: 'Footer links',
          cols: ['Label', 'Link'],
          items: [
            ['Home', '/'],
            ['About', '/about'],
            ['Events', '/events'],
            ['Reports', '/reports'],
            ['Mezmur', '/mezmur'],
            ['Teachings', '/teachings'],
            ['Gallery', '/gallery'],
            ['Contact', '/contact'],
          ],
        },
      },
    ],
  },
};
