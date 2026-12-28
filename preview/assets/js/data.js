/* Arcana Intelligence — content.
   Everything a person would edit lives here: links, fields, papers, blog
   posts, workshops and people. main.js reads this file and draws the page.

   A card is always referred to by its number, 0 (The Fool) to 21 (The World). */

window.ARCANA = {
  /* ----------------------------------------------------------------------
     Links. Leave `email` or `join` empty and the buttons fall back to GitHub.
     ---------------------------------------------------------------------- */
  links: {
    github: "https://github.com/Arcana-Intelligence",
    email: "", // e.g. "hello@arcana-intelligence.org"
    join: "", // a form, a group invite, or a mailto: link
  },

  /* ----------------------------------------------------------------------
     What we study. `card` is the Major Arcana card of the work that leads the
     direction; it is what comes up in the draw. Leave it null and the card
     stays face down. `tone` picks the colour of a member's card
     (royal, violet, night or paper).

     TODO(Arcana): the four `card` values are placeholders, not decisions.
     ---------------------------------------------------------------------- */
  fields: [
    {
      id: "multimodal",
      name: "Multimodal Intelligence",
      short: "Multimodal",
      blurb: "Understanding and generation across image, video and language.",
      card: 14,
      tone: "royal",
    },
    {
      id: "physical",
      name: "Physical Intelligence",
      short: "Physical",
      blurb: "Embodied data, perception, learning, control and physical interaction.",
      card: 7,
      tone: "violet",
    },
    {
      id: "agentic",
      name: "Agentic Intelligence",
      short: "Agentic",
      blurb: "Agents, and the general abilities they rely on.",
      card: 1,
      tone: "night",
    },
    {
      id: "science",
      name: "AI for Science",
      short: "Science",
      blurb: "Models as instruments for scientific discovery.",
      card: 17,
      tone: "paper",
    },
  ],

  /* How we go about it. Not shown on the page for now; papers still record it. */
  crafts: [
    { id: "data", name: "Data", blurb: "Build what models learn from." },
    { id: "evaluation", name: "Evaluation", blurb: "Agree on how to measure." },
    { id: "modeling", name: "Modeling", blurb: "Train what comes next." },
    { id: "probes", name: "Probes", blurb: "Small experiments, written up." },
  ],

  /* ----------------------------------------------------------------------
     Papers. Each one sits at a field and a craft, and holds one card.
     A paper without `title` is shown face down ("to be dealt"); `hint` says
     what is coming.

     TODO(Arcana): the card for FreePair (14, Temperance) and the seats of the
     two unreleased works are placeholders until the authors confirm them.
     ---------------------------------------------------------------------- */
  papers: [
    {
      id: "freepair",
      title: "FreePair",
      subtitle: "Scaling Video Editing Pretraining with Real-World Videos",
      authors: "Wei, Liang, Li et al.",
      year: 2026,
      field: "multimodal",
      craft: "data",
      card: 14,
      gist:
        "Editing pairs used to be synthesized. FreePair finds 1.3M matched pairs already present in 40M real clips, so a video editor can pretrain on real footage on both sides.",
      why:
        "Water runs from one cup into the other: a real clip flows into its matched pair, and real pretraining is blended with synthetic post-training.",
      links: [{ label: "Project page", href: "https://freepair.github.io/" }],
    },
    {
      id: "embodied-data",
      hint: "An open pipeline for embodied data",
      field: "physical",
      craft: "data",
    },
    {
      id: "perception",
      hint: "A perception model built to be reused",
      field: "physical",
      craft: "modeling",
    },
  ],

  /* ----------------------------------------------------------------------
     Readings (blog) and The Spread (workshops). Empty lists show an
     invitation instead. Entry shape:
       { title: "", date: "2027-01-15", by: "", href: "", note: "" }
     ---------------------------------------------------------------------- */
  readings: [],
  spreads: [],

  /* ----------------------------------------------------------------------
     People. Each member holds one card of the 22; the cards nobody holds are
     shown as open seats. `fields` takes up to two field ids, the first one
     colours the card. `links` takes any of: home, scholar, github, email.

     TODO(Arcana): these four entries are placeholders. Replace them.
     ---------------------------------------------------------------------- */
  people: [
    {
      name: "Member One",
      school: "University",
      card: 9,
      fields: ["multimodal"],
      focus: "Video generation and editing",
      links: { home: "#", scholar: "#", github: "#" },
    },
    {
      name: "Member Two",
      school: "University",
      card: 7,
      fields: ["physical", "multimodal"],
      focus: "Embodied data and perception",
      links: { home: "#", scholar: "#" },
    },
    {
      name: "Member Three",
      school: "University",
      card: 1,
      fields: ["agentic"],
      focus: "Agents that use tools",
      links: { home: "#", github: "#" },
    },
    {
      name: "Member Four",
      school: "University",
      card: 17,
      fields: ["science", "agentic"],
      focus: "Models for scientific discovery",
      links: { home: "#", scholar: "#", github: "#" },
    },
  ],

  /* ----------------------------------------------------------------------
     The 22 cards. `says` is the one line shown when a card is drawn.
     ---------------------------------------------------------------------- */
  deck: [
    { n: "0", id: "00-the-fool", en: "The Fool", zh: "愚者", says: "The first step into the unknown." },
    { n: "I", id: "01-the-magician", en: "The Magician", zh: "魔术师", says: "Tools on the table, put to work." },
    { n: "II", id: "02-the-high-priestess", en: "The High Priestess", zh: "女祭司", says: "What is known but not yet shown." },
    { n: "III", id: "03-the-empress", en: "The Empress", zh: "皇后", says: "Growth that feeds what comes after." },
    { n: "IV", id: "04-the-emperor", en: "The Emperor", zh: "皇帝", says: "Structure, and the order it keeps." },
    { n: "V", id: "05-the-hierophant", en: "The Hierophant", zh: "教皇", says: "Teaching, and what gets passed on." },
    { n: "VI", id: "06-the-lovers", en: "The Lovers", zh: "恋人", says: "Two things joined by choice." },
    { n: "VII", id: "07-the-chariot", en: "The Chariot", zh: "战车", says: "Opposing forces steered one way." },
    { n: "VIII", id: "08-strength", en: "Strength", zh: "力量", says: "Power held with restraint." },
    { n: "IX", id: "09-the-hermit", en: "The Hermit", zh: "隐者", says: "Independent search, by your own light." },
    { n: "X", id: "10-wheel-of-fortune", en: "Wheel of Fortune", zh: "命运之轮", says: "Cycles, and what changes with them." },
    { n: "XI", id: "11-justice", en: "Justice", zh: "正义", says: "A common scale to measure by." },
    { n: "XII", id: "12-the-hanged-man", en: "The Hanged Man", zh: "倒吊人", says: "The same problem, seen upside down." },
    { n: "XIII", id: "13-death", en: "Death", zh: "死神", says: "An ending that makes room." },
    { n: "XIV", id: "14-temperance", en: "Temperance", zh: "节制", says: "Two sources blended into one." },
    { n: "XV", id: "15-the-devil", en: "The Devil", zh: "恶魔", says: "A dependence made visible." },
    { n: "XVI", id: "16-the-tower", en: "The Tower", zh: "高塔", says: "An assumption struck down." },
    { n: "XVII", id: "17-the-star", en: "The Star", zh: "星星", says: "Direction, after the dark." },
    { n: "XVIII", id: "18-the-moon", en: "The Moon", zh: "月亮", says: "A path through uncertainty." },
    { n: "XIX", id: "19-the-sun", en: "The Sun", zh: "太阳", says: "Clarity that reaches everyone." },
    { n: "XX", id: "20-judgement", en: "Judgement", zh: "审判", says: "Old work called up and weighed again." },
    { n: "XXI", id: "21-the-world", en: "The World", zh: "世界", says: "A whole, brought together." },
  ],
};
