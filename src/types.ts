export interface Campaign {
  totalCollected: number;
  goal: number;
  status: 'active' | 'completed';
  laptopModel?: string;
  laptopPrice?: number;
  laptopImage?: string;
  laptopImages?: string[];
  thankYouNote?: string;
  upiId?: string;
  upiBank?: string;
  upiQrImage?: string;
  updatedAt: any; // Timestamp

  // Custom Editable Info Fields
  title?: string;
  description?: string;
  studentName?: string;
  studentRole?: string;
  studentLocation?: string;
  studentEmail?: string;
  studentTag1?: string;
  studentTag2?: string;
  storyTitle?: string;
  storyParagraph1?: string;
  storyParagraph2?: string;
  storyParagraph3?: string;
  whyHeading?: string;
  whyText?: string;
  specTarget?: string;
  specBudget?: string;
  specProcessor?: string;
  specRAM?: string;
  specSSD?: string;
  startedDate?: string;
}

export interface Donation {
  id?: string;
  donorName: string;
  amount: number;
  message?: string;
  timestamp: any; // Timestamp
}

export interface Comment {
  id: string;
  name: string;
  message: string;
  timestamp: any; // Timestamp
  isDonor: boolean;
  donationAmount?: number;
  likes: number;
}

export interface Reply {
  id: string;
  name: string;
  message: string;
  timestamp: any; // Timestamp
}
