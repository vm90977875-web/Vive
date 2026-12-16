export type Language = 'EN' | 'HI';

export const TRANSLATIONS: Record<
  Language,
  {
    brand: string;
    heroTitle: string;
    heroSubtitle: string;
    navPhoto: string;
    navSignature: string;
    navPdf: string;
    navCalculators: string;
    navAdmin: string;
    signIn: string;
    signOut: string;
    signingIn: string;
    languageLabel: string;
    themeLight: string;
    themeDark: string;
    tools: {
      photo: { title: string; desc: string };
      signature: { title: string; desc: string };
      pdf: { title: string; desc: string };
      idmerge: { title: string; desc: string };
      printsheet: { title: string; desc: string };
      calculators: { title: string; desc: string };
    };
    common: {
      uploadImage: string;
      loadSample: string;
      download: string;
      exportPdf: string;
      exportPng: string;
      exportJpg: string;
      processing: string;
      reset: string;
      targetKb: string;
      actualSize: string;
      dimensions: string;
      examPreset: string;
      sponsored: string;
      readyToExport: string;
    };
  }
> = {
  EN: {
    brand: 'FormReady Studio',
    heroTitle: 'Exam-Ready Photos, Signatures & PDFs in Seconds',
    heroSubtitle:
      'Exact binary-search KB compression, paper signature cleaning, ID card merging, print sheets, and eligibility calculators—processed privately in your browser.',
    navPhoto: 'Photo Resizer',
    navSignature: 'Signature',
    navPdf: 'PDF & Merge',
    navCalculators: 'Calculators',
    navAdmin: 'Admin Console',
    signIn: 'Sign in with Google',
    signOut: 'Sign Out',
    signingIn: 'Signing in...',
    languageLabel: 'Language',
    themeLight: 'Light',
    themeDark: 'Dark',
    tools: {
      photo: {
        title: 'Smart Photo Resizer',
        desc: 'Resize to exact exam dimensions with binary-search KB compression & optional Name/DOP slate.',
      },
      signature: {
        title: 'Signature Pad & Paper Cleaner',
        desc: 'Draw crisp digital signatures or remove paper shadows from scanned ink photos.',
      },
      pdf: {
        title: 'Image-to-PDF Compressor',
        desc: 'Combine mark sheets & certificates into a single A4 PDF under strict portal KB limits.',
      },
      idmerge: {
        title: 'ID Card Merger',
        desc: 'Align front and back Aadhaar, PAN, or Voter ID scans onto one clean printable page.',
      },
      printsheet: {
        title: 'Print Sheet Maker',
        desc: 'Arrange 4–30 passport copies with cut guides on 4×6 photo paper or A4 sheets.',
      },
      calculators: {
        title: 'Age & CGPA Calculators',
        desc: 'Exact cut-off date age verification and university CGPA-to-percentage conversion.',
      },
    },
    common: {
      uploadImage: 'Upload Image',
      loadSample: 'Load Sample',
      download: 'Download Output',
      exportPdf: 'Download PDF',
      exportPng: 'Download PNG',
      exportJpg: 'Download JPEG',
      processing: 'Compressing...',
      reset: 'Reset',
      targetKb: 'Target Max KB',
      actualSize: 'Output Size',
      dimensions: 'Dimensions',
      examPreset: 'Exam Preset',
      sponsored: 'Featured Partner',
      readyToExport: 'Ready',
    },
  },
  HI: {
    brand: 'FormReady Studio',
    heroTitle: 'परीक्षा के लिए सटीक फोटो, हस्ताक्षर और PDF सेकंडों में तैयार करें',
    heroSubtitle:
      'सटीक KB कम्प्रेशन, पेपर सिग्नेचर क्लीनर, आईडी कार्ड मर्जर, प्रिंट शीट और पात्रता कैलकुलेटर—सब कुछ सीधे आपके ब्राउज़र में सुरक्षित रूप से।',
    navPhoto: 'फोटो रीसाइज़र',
    navSignature: 'हस्ताक्षर',
    navPdf: 'PDF व मर्ज',
    navCalculators: 'कैलकुलेटर',
    navAdmin: 'एडमिन पैनल',
    signIn: 'Google से साइन इन करें',
    signOut: 'साइन आउट',
    signingIn: 'साइन इन हो रहा है...',
    languageLabel: 'भाषा',
    themeLight: 'लाइट',
    themeDark: 'डार्क',
    tools: {
      photo: {
        title: 'स्मार्ट फोटो रीसाइज़र',
        desc: 'बाइनरी-सर्च KB कम्प्रेशन और नाम/तारीख स्लेट के साथ सटीक परीक्षा फोटो बनाएं।',
      },
      signature: {
        title: 'सिग्नेचर पैड व पेपर क्लीनर',
        desc: 'साफ डिजिटल हस्ताक्षर बनाएं या कागज़ की फोटो से परछाई हटाएं।',
      },
      pdf: {
        title: 'इमेज-टू-PDF कम्प्रेसर',
        desc: 'मार्कशीट और प्रमाणपत्रों को पोर्टल की KB सीमा के अंदर एक A4 PDF में जोड़ें।',
      },
      idmerge: {
        title: 'ID कार्ड मर्जर',
        desc: 'आधार, पैन या वोटर आईडी के आगे और पीछे के हिस्से को एक पेज पर मिलाएं।',
      },
      printsheet: {
        title: 'प्रिंट शीट मेकर',
        desc: '4×6 या A4 शीट पर कट गाइड के साथ 4 से 30 पासपोर्ट फोटो व्यवस्थित करें।',
      },
      calculators: {
        title: 'आयु व CGPA कैलकुलेटर',
        desc: 'सटीक कट-ऑफ तिथि आयु गणना और विश्वविद्यालय CGPA से प्रतिशत रूपांतरण।',
      },
    },
    common: {
      uploadImage: 'फोटो अपलोड करें',
      loadSample: 'सैंपल लोड करें',
      download: 'आउटपुट डाउनलोड करें',
      exportPdf: 'PDF डाउनलोड करें',
      exportPng: 'PNG डाउनलोड करें',
      exportJpg: 'JPEG डाउनलोड करें',
      processing: 'कम्प्रेस हो रहा है...',
      reset: 'रीसेट',
      targetKb: 'लक्ष्य अधिकतम KB',
      actualSize: 'आउटपुट साइज़',
      dimensions: 'आकार (px)',
      examPreset: 'परीक्षा प्रीसेट',
      sponsored: 'प्रायोजित',
      readyToExport: 'तैयार',
    },
  },
};
