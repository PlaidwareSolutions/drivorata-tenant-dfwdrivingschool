// School policies and fees, from dfwdrivingschool.com (read 2026-11-30).
// Where the old site disagreed with itself we use the value on the page that
// owns the rule (road-test page for road-test fees, FAQ for refunds) and the
// value that appears most often (4% card fee). Prices that are sold online
// come from the Drivorata catalog instead and are not repeated here.

export interface PolicySection {
  id: string;
  title: string;
  intro?: string;
  points: string[];
}

export const POLICY_SECTIONS: PolicySection[] = [
  {
    id: "cancel",
    title: "Cancelling or moving a lesson",
    intro: "A lesson reserves a car and an instructor for you.",
    points: [
      "Teens: cancel or move a lesson at least 24 hours ahead.",
      "Adults and road tests: cancel or move at least 48 hours ahead.",
      "Late cancellations and no-shows cost $35, paid before you rebook.",
      "Cancel from your account if you booked there. If the office booked it for you, call or email the office.",
      "Come 5 minutes early with your original, unexpired learner permit. Wear glasses or contacts if your permit has restriction A.",
    ],
  },
  {
    id: "road-test",
    title: "Road test changes and refunds",
    points: [
      "A $35 admin fee applies if you cancel or reschedule, or if the test can't go ahead because of missing documents, a car that fails the check, or arriving late.",
      "If you cancel, we keep the admin fee and refund the rest. The school-car rental is not refundable.",
      "Refunds take up to 10 business days at Plano and 15 at Frisco East.",
    ],
  },
  {
    id: "refunds",
    title: "Refunds for classes and lessons",
    intro: "Refunds are based on the instruction received up to the last day you attended, or the day we get your written notice, whichever is first.",
    points: [
      "You get a full refund if we don't accept your enrollment, if we cancel the course, or if you enrolled because of something we got wrong in our advertising.",
      "Every other refund has a $35 admin fee and, for card payments, the 4% card fee taken off.",
      "Refunds are paid within 30 days of your request to the office.",
    ],
  },
  {
    id: "contract",
    title: "Teen course: 180 days to finish",
    intro: "Texas (TDLR) gives each teen student 180 days from the first day of class to finish the classroom, make-ups and driving lessons. After that the contract is cancelled unless you buy an extension.",
    points: [
      "1 to 2 lessons left: 30-day extension, $35.",
      "2 to 4 lessons left: 90-day extension, $75.",
      "5 to 7 lessons left: 120-day extension, $90.",
    ],
  },
  {
    id: "makeup",
    title: "Missed classes",
    points: [
      "Texas allows a teen to miss up to 5 classroom days without being dropped.",
      "Every missed day must be made up. Each make-up is $5 and is done online.",
    ],
  },
  {
    id: "payment",
    title: "Paying",
    points: [
      "Pay online by card, or at the office by cash, check or card.",
      "Card payments have a 4% transaction fee.",
      "You can split a course into 2 payments. Promotional prices must be paid in full.",
      "A late payment costs $25. The completion certificate is issued once the balance is paid.",
    ],
  },
];

/** Fees the office charges outside the online catalog. Two values = Plano, Frisco East. */
export const OTHER_FEES: Array<{ name: string; plano: string; frisco?: string }> = [
  { name: "Missed lesson or late cancellation", plano: "$35" },
  { name: "Classroom make-up, per day", plano: "$5" },
  { name: "Teen Fast Track (we schedule the drives)", plano: "$150" },
  { name: "Late payment", plano: "$25" },
  { name: "Duplicate certificate", plano: "$35", frisco: "$40" },
  { name: "Returned check", plano: "$35" },
  { name: "Insurance discount certificate (up to 15% off for 3 years)", plano: "$35" },
  { name: "Student driver car magnets", plano: "$20" },
  { name: "DPS submission fee", plano: "$65" },
];
