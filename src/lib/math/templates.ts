/*
 * Every formula a Bangladeshi textbook question may need (SSC / HSC / admission / BCS): general and
 * higher maths, physics, chemistry, biology, ICT, statistics, accounting. Used by the equation
 * editor (components/editor/equation-dialog.tsx) as insert buttons.
 *
 * `tex` is inserted as is; `#?` marks a box to fill (MathLive placeholder). For the button picture
 * the boxes are drawn as □ (`previewTex`). Chemistry uses mhchem (\ce, \pu), which KaTeX renders.
 * Pure data: no imports, safe on the server and in tests.
 */

export type MathItem = { tex: string; bn?: string; en?: string };
export type MathGroup = { id: string; bn: string; en: string; items: MathItem[]; keys?: string };

const i = (tex: string, bn?: string, en?: string): MathItem => ({ tex, bn, en });

export const MATH_GROUPS: MathGroup[] = [
  {
    id: "basic",
    bn: "মৌলিক",
    en: "Basic",
    keys: "fraction power root ভগ্নাংশ ঘাত বর্গমূল",
    items: [
      i("\\frac{#?}{#?}", "ভগ্নাংশ", "Fraction"),
      i("#?\\frac{#?}{#?}", "মিশ্র ভগ্নাংশ", "Mixed fraction"),
      i("#?^{#?}", "ঘাত", "Power"),
      i("#?_{#?}", "নিচে লেখা", "Subscript"),
      i("#?_{#?}^{#?}", "ওপরে-নিচে", "Sub and power"),
      i("\\sqrt{#?}", "বর্গমূল", "Square root"),
      i("\\sqrt[#?]{#?}", "n-তম মূল", "nth root"),
      i("\\left(#?\\right)", "বন্ধনী ( )", "Brackets"),
      i("\\left\\{#?\\right\\}", "বন্ধনী { }", "Braces"),
      i("\\left[#?\\right]", "বন্ধনী [ ]", "Square brackets"),
      i("\\left|#?\\right|", "পরম মান", "Absolute value"),
      i("\\pm"), i("\\mp"), i("\\times"), i("\\div"), i("\\cdot"),
      i("="), i("\\neq"), i("\\approx"), i("\\equiv"), i("<"), i(">"), i("\\leq"), i("\\geq"), i("\\ll"), i("\\gg"),
      i("\\infty", "অসীম", "Infinity"), i("\\%"), i("#?^\\circ", "ডিগ্রি", "Degree"), i("#?:#?", "অনুপাত", "Ratio"), i("#?::#?", "সমানুপাত", "Proportion"),
      i("0.\\overline{#?}", "আবৃত্ত দশমিক", "Recurring decimal"), i("0.\\dot{#?}", "আবৃত্ত (বিন্দু)", "Recurring (dot)"),
      i("#?\\times10^{#?}", "বৈজ্ঞানিক রূপ", "Scientific notation"),
      i("\\therefore", "অতএব", "Therefore"), i("\\because", "যেহেতু", "Because"),
    ],
  },
  {
    id: "algebra",
    bn: "বীজগণিত",
    en: "Algebra",
    keys: "log factorial permutation combination quadratic লগ বিন্যাস সমাবেশ",
    items: [
      i("\\log_{#?}{#?}", "লগ", "Log"), i("\\log{#?}"), i("\\ln{#?}"), i("e^{#?}"),
      i("#?!", "ফ্যাক্টরিয়াল", "Factorial"),
      i("{}^{#?}P_{#?}", "বিন্যাস", "Permutation"), i("{}^{#?}C_{#?}", "সমাবেশ", "Combination"), i("\\binom{#?}{#?}"),
      i("x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}", "দ্বিঘাত সূত্র", "Quadratic formula"),
      i("(a+b)^2=a^2+2ab+b^2"), i("(a-b)^2=a^2-2ab+b^2"), i("a^2-b^2=(a+b)(a-b)"), i("(a+b)^3=a^3+3a^2b+3ab^2+b^3"),
      i("\\begin{cases}#?\\\\#?\\end{cases}", "সমীকরণ জোট", "System of equations"),
      i("\\begin{cases}#? & \\text{if } #?\\\\#? & \\text{otherwise}\\end{cases}", "শর্তসাপেক্ষ ফাংশন", "Piecewise"),
      i("f(x)=#?"), i("f^{-1}(x)"), i("(f\\circ g)(x)"), i("\\lfloor #? \\rfloor"), i("\\lceil #? \\rceil"),
      i("\\sum_{#?}^{#?}#?", "যোগফল", "Sum"), i("\\prod_{#?}^{#?}#?", "গুণফল", "Product"),
      i("a_n=a+(n-1)d", "সমান্তর ধারা", "AP term"), i("S_n=\\frac{n}{2}\\{2a+(n-1)d\\}"), i("a_n=ar^{n-1}", "গুণোত্তর ধারা", "GP term"), i("S_n=\\frac{a(r^n-1)}{r-1}"),
      i("z=a+ib", "জটিল সংখ্যা", "Complex number"), i("\\bar{z}"), i("|z|=\\sqrt{a^2+b^2}"), i("i^2=-1"),
    ],
  },
  {
    id: "geometry",
    bn: "জ্যামিতি",
    en: "Geometry",
    keys: "angle triangle parallel perpendicular কোণ ত্রিভুজ সমান্তরাল লম্ব বৃত্ত",
    items: [
      i("\\angle #?", "কোণ", "Angle"), i("\\measuredangle"), i("\\triangle #?", "ত্রিভুজ", "Triangle"), i("\\square #?", "চতুর্ভুজ", "Quadrilateral"),
      i("\\parallel", "সমান্তরাল", "Parallel"), i("\\perp", "লম্ব", "Perpendicular"), i("\\cong", "সর্বসম", "Congruent"), i("\\sim", "সদৃশ", "Similar"),
      i("\\overline{#?}", "রেখাংশ", "Segment"), i("\\overleftrightarrow{#?}", "রেখা", "Line"), i("\\overrightarrow{#?}", "রশ্মি", "Ray"), i("\\overset{\\frown}{#?}", "চাপ", "Arc"),
      i("\\odot", "বৃত্ত", "Circle"), i("\\pi"), i("#?^\\circ"), i("#?'"), i("#?''"),
      i("\\triangle ABC\\cong\\triangle DEF"), i("AB^2=BC^2+CA^2", "পিথাগোরাস", "Pythagoras"),
      i("\\pi r^2", "বৃত্তের ক্ষেত্রফল", "Circle area"), i("2\\pi r"), i("\\frac{1}{2}\\times #?\\times #?", "ত্রিভুজের ক্ষেত্রফল", "Triangle area"),
      i("\\sqrt{s(s-a)(s-b)(s-c)}", "হেরনের সূত্র", "Heron"), i("\\frac{4}{3}\\pi r^3", "গোলকের আয়তন", "Sphere volume"), i("\\frac{1}{3}\\pi r^2h"),
      i("(x-h)^2+(y-k)^2=r^2", "বৃত্তের সমীকরণ", "Circle equation"), i("y=mx+c", "সরলরেখা", "Straight line"), i("\\frac{y-y_1}{y_2-y_1}=\\frac{x-x_1}{x_2-x_1}"),
      i("\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}", "দূরত্ব", "Distance"), i("y^2=4ax", "পরাবৃত্ত", "Parabola"), i("\\frac{x^2}{a^2}+\\frac{y^2}{b^2}=1", "উপবৃত্ত", "Ellipse"),
    ],
  },
  {
    id: "trig",
    bn: "ত্রিকোণমিতি",
    en: "Trigonometry",
    keys: "sin cos tan theta ত্রিকোণমিতি",
    items: [
      i("\\sin #?"), i("\\cos #?"), i("\\tan #?"), i("\\cot #?"), i("\\sec #?"), i("\\csc #?"),
      i("\\sin^{-1} #?"), i("\\cos^{-1} #?"), i("\\tan^{-1} #?"), i("\\sin^2\\theta"),
      i("\\theta"), i("\\alpha"), i("\\beta"), i("\\phi"),
      i("\\sin^2\\theta+\\cos^2\\theta=1"), i("\\sec^2\\theta-\\tan^2\\theta=1"), i("\\csc^2\\theta-\\cot^2\\theta=1"),
      i("\\sin(A+B)=\\sin A\\cos B+\\cos A\\sin B"), i("\\cos 2A=\\cos^2A-\\sin^2A"), i("\\tan 2A=\\frac{2\\tan A}{1-\\tan^2A}"),
      i("\\frac{a}{\\sin A}=\\frac{b}{\\sin B}=\\frac{c}{\\sin C}", "সাইন সূত্র", "Sine rule"), i("a^2=b^2+c^2-2bc\\cos A", "কোসাইন সূত্র", "Cosine rule"),
      i("\\pi^c=180^\\circ", "রেডিয়ান", "Radian"),
    ],
  },
  {
    id: "calculus",
    bn: "ক্যালকুলাস",
    en: "Calculus",
    keys: "limit derivative integral সীমা অন্তরীকরণ যোগজীকরণ",
    items: [
      i("\\lim_{x\\to #?}#?", "সীমা", "Limit"), i("\\lim_{x\\to\\infty}#?"), i("\\lim_{h\\to0}\\frac{f(x+h)-f(x)}{h}"),
      i("\\frac{d}{dx}#?", "অন্তরজ", "Derivative"), i("\\frac{dy}{dx}"), i("\\frac{d^2y}{dx^2}"), i("f'(x)"), i("f''(x)"), i("\\frac{\\partial #?}{\\partial #?}", "আংশিক অন্তরজ", "Partial"),
      i("\\int #?\\,dx", "যোগজ", "Integral"), i("\\int_{#?}^{#?}#?\\,dx", "নির্দিষ্ট যোগজ", "Definite integral"), i("\\iint"), i("\\oint"),
      i("\\left[#?\\right]_{#?}^{#?}", "সীমার মান", "Evaluate"), i("\\Delta"), i("\\nabla"), i("\\delta"), i("+c"),
      i("\\frac{d}{dx}(x^n)=nx^{n-1}"), i("\\int x^n\\,dx=\\frac{x^{n+1}}{n+1}+c"), i("\\frac{d}{dx}(uv)=u\\frac{dv}{dx}+v\\frac{du}{dx}"),
    ],
  },
  {
    id: "sets",
    bn: "সেট ও যুক্তি",
    en: "Sets & logic",
    keys: "set union intersection subset সেট সংযোগ ছেদ উপসেট",
    items: [
      i("\\{#?\\}", "সেট", "Set"), i("\\{x:#?\\}", "সেট গঠন", "Set builder"), i("\\in"), i("\\notin"), i("\\subset"), i("\\subseteq"), i("\\supset"), i("\\not\\subset"),
      i("\\cup", "সংযোগ", "Union"), i("\\cap", "ছেদ", "Intersection"), i("\\setminus"), i("A'"), i("A^c"), i("\\emptyset"), i("\\varnothing"), i("U"),
      i("n(A\\cup B)=n(A)+n(B)-n(A\\cap B)"), i("P(A)", "শক্তি সেট", "Power set"), i("A\\times B"),
      i("\\mathbb{N}"), i("\\mathbb{Z}"), i("\\mathbb{Q}"), i("\\mathbb{R}"), i("\\mathbb{C}"),
      i("\\forall"), i("\\exists"), i("\\Rightarrow"), i("\\Leftrightarrow"), i("\\neg"), i("\\land"), i("\\lor"),
    ],
  },
  {
    id: "matrix",
    bn: "ম্যাট্রিক্স ও ভেক্টর",
    en: "Matrices & vectors",
    keys: "matrix determinant vector ম্যাট্রিক্স নির্ণায়ক ভেক্টর",
    items: [
      i("\\begin{pmatrix}#? & #?\\\\#? & #?\\end{pmatrix}", "২×২ ম্যাট্রিক্স", "2×2 matrix"),
      i("\\begin{pmatrix}#? & #? & #?\\\\#? & #? & #?\\\\#? & #? & #?\\end{pmatrix}", "৩×৩ ম্যাট্রিক্স", "3×3 matrix"),
      i("\\begin{bmatrix}#? & #?\\\\#? & #?\\end{bmatrix}"),
      i("\\begin{vmatrix}#? & #?\\\\#? & #?\\end{vmatrix}", "২×২ নির্ণায়ক", "2×2 determinant"),
      i("\\begin{vmatrix}#? & #? & #?\\\\#? & #? & #?\\\\#? & #? & #?\\end{vmatrix}", "৩×৩ নির্ণায়ক", "3×3 determinant"),
      i("A^{-1}"), i("A^T"), i("|A|"), i("\\text{adj}\\,A"), i("I_{#?}"),
      i("\\vec{#?}", "ভেক্টর", "Vector"), i("\\hat{i}"), i("\\hat{j}"), i("\\hat{k}"), i("\\hat{#?}", "একক ভেক্টর", "Unit vector"),
      i("\\vec{a}\\cdot\\vec{b}", "ডট গুণন", "Dot product"), i("\\vec{a}\\times\\vec{b}", "ক্রস গুণন", "Cross product"), i("|\\vec{a}|"),
      i("#?\\hat{i}+#?\\hat{j}+#?\\hat{k}"),
    ],
  },
  {
    id: "stats",
    bn: "পরিসংখ্যান ও সম্ভাবনা",
    en: "Statistics & probability",
    keys: "mean median mode probability গড় মধ্যক প্রচুরক সম্ভাবনা",
    items: [
      i("\\bar{x}", "গড়", "Mean"), i("\\bar{x}=\\frac{\\sum f_ix_i}{n}"), i("\\bar{x}=\\frac{\\sum x_i}{n}"),
      i("M_e=L+\\left(\\frac{\\frac{n}{2}-F_c}{f_m}\\right)\\times h", "মধ্যক", "Median"), i("M_o=L+\\frac{f_1}{f_1+f_2}\\times h", "প্রচুরক", "Mode"),
      i("\\sigma", "আদর্শ বিচ্যুতি", "Standard deviation"), i("\\sigma^2", "ভেদাঙ্ক", "Variance"), i("\\sigma=\\sqrt{\\frac{\\sum(x_i-\\bar{x})^2}{n}}"),
      i("Q_1"), i("Q_3"), i("\\mu"), i("r", "সহসম্পর্ক", "Correlation"),
      i("P(A)=\\frac{n(A)}{n(S)}", "সম্ভাবনা", "Probability"), i("P(A\\cup B)"), i("P(A\\cap B)"), i("P(A|B)"), i("P(\\bar{A})=1-P(A)"),
      i("\\sum_{i=1}^{n}x_i"),
    ],
  },
  {
    id: "physics",
    bn: "পদার্থবিজ্ঞান",
    en: "Physics",
    keys: "unit force velocity ohm একক বল বেগ রোধ",
    items: [
      i("\\text{m s}^{-1}", "বেগের একক", "m/s"), i("\\text{m s}^{-2}", "ত্বরণের একক", "m/s²"), i("\\text{kg m}^{-3}", "ঘনত্বের একক", "kg/m³"), i("\\text{N m}^{-2}"),
      i("\\text{J}"), i("\\text{W}"), i("\\text{Pa}"), i("\\Omega", "ওহম", "Ohm"), i("\\text{Hz}"), i("^\\circ\\text{C}"), i("\\text{K}"), i("\\mu\\text{F}"),
      i("\\vec{F}=m\\vec{a}"), i("v=u+at"), i("s=ut+\\frac{1}{2}at^2"), i("v^2=u^2+2as"), i("E_k=\\frac{1}{2}mv^2"), i("E_p=mgh"), i("P=\\frac{W}{t}"),
      i("F=G\\frac{m_1m_2}{r^2}", "মহাকর্ষ", "Gravitation"), i("V=IR", "ওহমের সূত্র", "Ohm's law"), i("F=\\frac{1}{4\\pi\\varepsilon_0}\\frac{q_1q_2}{r^2}", "কুলম্ব", "Coulomb"),
      i("E=mc^2"), i("E=h\\nu"), i("\\lambda=\\frac{h}{p}"), i("T=2\\pi\\sqrt{\\frac{l}{g}}", "সরল দোলক", "Pendulum"), i("PV=nRT"), i("\\eta=\\frac{W}{Q}\\times100\\%"),
      i("\\frac{1}{f}=\\frac{1}{u}+\\frac{1}{v}", "লেন্স", "Lens"), i("\\mu=\\frac{\\sin i}{\\sin r}", "প্রতিসরাঙ্ক", "Refraction"), i("N=N_0e^{-\\lambda t}", "তেজস্ক্রিয় ক্ষয়", "Decay"),
      i("\\lambda"), i("\\nu"), i("\\omega"), i("\\rho"), i("\\varepsilon_0"), i("\\mu_0"), i("\\hbar"), i("\\Delta"), i("\\propto"), i("\\dot{x}"), i("\\ddot{x}"),
    ],
  },
  {
    id: "chemistry",
    bn: "রসায়ন",
    en: "Chemistry",
    keys: "chemical reaction equation ion bond রাসায়নিক বিক্রিয়া আয়ন বন্ধন",
    items: [
      i("\\ce{H2O}", "সংকেত", "Formula"), i("\\ce{#? + #? -> #?}", "বিক্রিয়া", "Reaction"), i("\\ce{#? <=> #?}", "উভমুখী", "Reversible"),
      i("\\ce{->[\\Delta]}", "তাপ দিয়ে", "With heat"), i("\\ce{->[#?]}", "শর্তসহ তীর", "Arrow with condition"), i("\\ce{->[#?][#?]}", "ওপরে-নিচে শর্ত", "Two conditions"),
      i("\\ce{^{#?}_{#?}#?}", "আইসোটোপ", "Isotope"), i("\\ce{SO4^2-}", "আয়ন", "Ion"), i("\\ce{Fe^3+}"), i("\\ce{NH4+}"), i("\\ce{OH-}"),
      i("\\ce{(s)}", "কঠিন", "Solid"), i("\\ce{(l)}", "তরল", "Liquid"), i("\\ce{(g)}", "গ্যাস", "Gas"), i("\\ce{(aq)}", "দ্রবণ", "Aqueous"),
      i("\\ce{ ^}", "গ্যাস ওঠে", "Gas given off"), i("\\ce{ v}", "অধঃক্ষেপ", "Precipitate"),
      i("\\ce{CuSO4.5H2O}", "কেলাস পানি", "Hydrate"), i("\\ce{CH3-CH2-OH}", "একক বন্ধন", "Single bond"), i("\\ce{CH2=CH2}", "দ্বিবন্ধন", "Double bond"), i("\\ce{HC#CH}", "ত্রিবন্ধন", "Triple bond"),
      i("1s^2\\,2s^2\\,2p^6\\,3s^1", "ইলেকট্রন বিন্যাস", "Electron configuration"), i("\\ce{2H2 + O2 -> 2H2O}"), i("\\ce{N2 + 3H2 <=>[Fe][450^\\circ C] 2NH3}"),
      i("\\ce{6CO2 + 6H2O ->[light][chlorophyll] C6H12O6 + 6O2}", "সালোকসংশ্লেষণ", "Photosynthesis"),
      i("pH=-\\log[\\ce{H+}]", "pH", "pH"), i("\\pu{8.314 J mol-1 K-1}", "একক সহ মান", "Value with unit"), i("\\Delta H"), i("K_c=\\frac{[C]^c[D]^d}{[A]^a[B]^b}"),
      i("\\ce{->}"), i("\\ce{<-}"), i("\\ce{<=>>}"), i("\\ce{<<=>}"), i("\\ce{e-}"),
    ],
  },
  {
    id: "biology",
    bn: "জীববিজ্ঞান",
    en: "Biology",
    keys: "genetics ratio cross বংশগতি অনুপাত",
    items: [
      i("\\text{Tt}\\times\\text{Tt}", "সংকরায়ণ", "Cross"), i("3:1", "একসংকর অনুপাত", "Monohybrid ratio"), i("9:3:3:1", "দ্বিসংকর অনুপাত", "Dihybrid ratio"), i("1:2:1"),
      i("2n"), i("n"), i("\\text{X}^\\text{A}\\text{X}^\\text{a}", "লিঙ্গ-সংযুক্ত", "Sex-linked"), i("\\text{X}\\text{Y}"),
      i("\\ce{C6H12O6 + 6O2 -> 6CO2 + 6H2O + energy}", "শ্বসন", "Respiration"), i("\\text{ATP}"), i("\\ce{ADP + Pi -> ATP}"),
      i("\\text{K}^{\\infty}_{5}\\,\\text{C}_{5}\\,\\text{A}_{\\infty}\\,\\text{G}_{\\underline{1}}", "পুষ্পসংকেত", "Floral formula"),
    ],
  },
  {
    id: "ict",
    bn: "ICT ও ডিজিটাল",
    en: "ICT & digital",
    keys: "binary octal hex boolean gate logic বাইনারি বুলিয়ান গেট",
    items: [
      i("(#?)_2", "বাইনারি", "Binary"), i("(#?)_8", "অক্টাল", "Octal"), i("(#?)_{10}", "দশমিক", "Decimal"), i("(#?)_{16}", "হেক্সাডেসিমাল", "Hexadecimal"),
      i("(1011)_2=(11)_{10}"), i("2^{#?}"),
      i("\\overline{#?}", "NOT", "NOT"), i("A\\cdot B", "AND", "AND"), i("A+B", "OR", "OR"), i("A\\oplus B", "XOR", "XOR"), i("A\\odot B", "XNOR", "XNOR"),
      i("\\overline{A\\cdot B}", "NAND", "NAND"), i("\\overline{A+B}", "NOR", "NOR"),
      i("\\overline{A+B}=\\overline{A}\\cdot\\overline{B}", "ডি-মরগান", "De Morgan"), i("\\overline{A\\cdot B}=\\overline{A}+\\overline{B}"),
      i("Y=\\overline{A}B+A\\overline{B}"), i("A+\\overline{A}=1"), i("A\\cdot\\overline{A}=0"), i("A+AB=A"),
      i("\\text{1 KB}=2^{10}\\text{ Byte}"), i("\\text{1 Byte}=8\\text{ bit}"),
    ],
  },
  {
    id: "accounts",
    bn: "হিসাববিজ্ঞান ও অর্থনীতি",
    en: "Accounting & economics",
    keys: "interest profit taka সুদ মুনাফা টাকা",
    items: [
      i("\\text{৳}\\,#?", "টাকা", "Taka"), i("I=\\frac{Pnr}{100}", "সরল মুনাফা", "Simple interest"), i("A=P\\left(1+\\frac{r}{100}\\right)^n", "চক্রবৃদ্ধি", "Compound"),
      i("\\text{লাভ}=\\text{বিক্রয়মূল্য}-\\text{ক্রয়মূল্য}"), i("\\frac{#?}{#?}\\times100\\%", "শতকরা", "Percentage"),
      i("E_d=\\frac{\\Delta Q/Q}{\\Delta P/P}", "চাহিদার স্থিতিস্থাপকতা", "Elasticity"), i("MC=\\frac{\\Delta TC}{\\Delta Q}"), i("\\text{GDP}=C+I+G+(X-M)"),
    ],
  },
  {
    id: "greek",
    bn: "গ্রিক অক্ষর",
    en: "Greek",
    keys: "alpha beta greek গ্রিক",
    items: ["alpha", "beta", "gamma", "delta", "epsilon", "varepsilon", "zeta", "eta", "theta", "vartheta", "iota", "kappa", "lambda", "mu", "nu", "xi", "pi", "rho", "sigma", "tau", "upsilon", "phi", "varphi", "chi", "psi", "omega", "Gamma", "Delta", "Theta", "Lambda", "Xi", "Pi", "Sigma", "Phi", "Psi", "Omega"].map((g) => i(`\\${g}`)),
  },
  {
    id: "arrows",
    bn: "তীর ও চিহ্ন",
    en: "Arrows & signs",
    keys: "arrow তীর",
    items: [
      i("\\rightarrow"), i("\\leftarrow"), i("\\leftrightarrow"), i("\\Rightarrow"), i("\\Leftarrow"), i("\\Leftrightarrow"), i("\\uparrow"), i("\\downarrow"),
      i("\\rightleftharpoons"), i("\\longrightarrow"), i("\\mapsto"), i("\\xrightarrow{#?}"), i("\\xleftarrow{#?}"),
      i("\\star"), i("\\bullet"), i("\\circ"), i("\\checkmark"), i("\\dagger"), i("\\ldots"), i("\\cdots"), i("\\vdots"), i("\\ddots"),
    ],
  },
];

/** The picture on a button: boxes to fill drawn as □. */
export const previewTex = (tex: string) => tex.replaceAll("#?", "\\square");

/** The text to insert where there is no visual editor (boxes left empty). */
export const plainTex = (tex: string) => tex.replaceAll("#?", "");

/**
 * Plain symbols for any text box (no equation needed): typed as they are, so they work in
 * options, answers and posts without $…$.
 */
export const QUICK_SYMBOLS = ["°", "×", "÷", "±", "√", "π", "∞", "≤", "≥", "≠", "≈", "∴", "∵", "∠", "△", "⊥", "∥", "→", "⇌", "↑", "↓", "α", "β", "θ", "λ", "μ", "Ω", "Δ", "Σ", "৳", "½", "¼", "²", "³", "₂", "₃"];
