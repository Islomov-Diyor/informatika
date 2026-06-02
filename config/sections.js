const sections = [
  {
    slug: 'fan-haqida',
    title: 'Fan haqida',
    description: "Fan tavsifi, maqsadi, vazifalari va umumiy ma'lumotlar.",
    kind: 'materials',
    icon: 'info',
    color: 'indigo'
  },
  {
    slug: 'mavzular-modullar',
    title: 'Mavzular / Modullar',
    description: "Fan bo'yicha mavzular va modullar.",
    kind: 'topics',
    path: '/topics',
    icon: 'modules',
    color: 'blue'
  },
  {
    slug: 'videodarslar',
    title: 'Videodarslar',
    description: "YouTube orqali qo'shilgan videodarslar sayt ichida ko'riladi.",
    kind: 'videos',
    icon: 'video',
    color: 'red'
  },
  {
    slug: 'nazariy-materiallar',
    title: 'Nazariy materiallar',
    description: "Ma'ruza va nazariy o'quv materiallari.",
    kind: 'materials',
    materialType: 'lecture',
    icon: 'book',
    color: 'emerald'
  },
  {
    slug: 'amaliy-topshiriqlar',
    title: 'Amaliy topshiriqlar',
    description: "Amaliy mashg'ulotlar, laboratoriya ishlari va topshiriqlar.",
    kind: 'materials',
    materialType: 'lab',
    icon: 'tasks',
    color: 'orange'
  },
  {
    slug: 'testlar',
    title: 'Testlar',
    description: 'Admin paneldan kiritilgan testlar.',
    kind: 'tests',
    icon: 'test',
    color: 'green'
  },
  {
    slug: 'loyiha-ishlari',
    title: 'Loyiha ishlari',
    description: 'Loyiha topshiriqlari va talablar.',
    kind: 'materials',
    icon: 'project',
    color: 'purple'
  },
  {
    slug: 'elektron-portfolio',
    title: 'Elektron portfolio',
    description: "Portfolio bo'yicha namunalar va yo'riqlar.",
    kind: 'materials',
    icon: 'portfolio',
    color: 'cyan'
  },
  {
    slug: 'glossariy',
    title: 'Glossariy',
    description: 'Asosiy atamalar va tushunchalar.',
    kind: 'materials',
    icon: 'glossary',
    color: 'amber'
  },
  {
    slug: 'foydali-havolalar',
    title: 'Foydali havolalar',
    description: "Foydali manbalar va havolalar ro'yxati.",
    kind: 'materials',
    icon: 'links',
    color: 'sky'
  },
  {
    slug: 'aloqa-savol-javob',
    title: 'Aloqa / Savol-javob',
    description: "Aloqa ma'lumotlari va ko'p beriladigan savollar.",
    kind: 'materials',
    icon: 'qa',
    color: 'rose'
  },
  {
    slug: 'yoriqnomalar',
    title: "Yo'riqnomalar",
    description: "Platformadan foydalanish bo'yicha yo'riqnomalar.",
    kind: 'materials',
    materialType: 'syllabus',
    icon: 'guide',
    color: 'slate'
  }
];

function getSection(slug) {
  return sections.find(section => section.slug === slug);
}

module.exports = { sections, getSection };
