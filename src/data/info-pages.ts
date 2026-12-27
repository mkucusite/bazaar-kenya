import type { InfoSection } from "../lib/info-text.js";

/** The text of each help and legal page, by address. */
export const INFO_PAGES: Record<string, InfoSection[]> = {
  "about": [
    { title: "What you can do here", text: "- Buy and sell in the [marketplace](/search).\n- Find a [service](/services): fundis, salons, car hire, hotels, doctors and more.\n- Look for work or post a [job](/jobs).\n- Host an [event](/events) or sell a [digital product](/digital-store).\n- Follow or run a 2027 [campaign](/politics)." },
    { title: "How it works", text: "People publish, and buyers call, WhatsApp or chat with them directly. KenyaAdvert does not own or deliver what is listed, so please read the [safety tips](/safety-tips) before you pay anyone." },
    { title: "What it costs", text: "A standard ad is free. You pay only for extra visibility, such as [Silver and Gold ads](/credits) or [banner placements](/advertise). Payments are by M-Pesa." },
    { title: "Talk to us", text: "Write to [support@kenyaadverts.com](mailto:support@kenyaadverts.com) about anything: a problem, a partnership or help with your first ad." },
  ],
  "terms": [
    { title: "Acceptance of Terms", text: "By accessing or using KenyaAdvert (kenyaadverts.com), you agree to be bound by these Terms of Service. If you do not agree, do not use the platform." },
    { title: "Platform Description", text: "KenyaAdvert is an online classifieds marketplace that connects buyers and sellers across Kenya. We do not own, sell, or buy any items listed on the platform. We serve as an intermediary to facilitate transactions between users." },
    { title: "User Accounts", text: "You must provide accurate information when creating an account. You are responsible for maintaining the security of your account credentials. You must be at least 18 years old to use this service." },
    { title: "Listing Guidelines", text: "Users must not post illegal items, counterfeit goods, stolen property, weapons, drugs, or any content that violates Kenyan law. KenyaAdvert reserves the right to remove any listing that violates these guidelines without notice." },
    { title: "Payments & Credits", text: "Premium listing packages (Gold, Silver) require payment via M-Pesa. All payments are non-refundable once a listing has been published. Credits purchased on the platform have no cash value and cannot be transferred." },
    { title: "Limitation of Liability", text: "KenyaAdvert is not responsible for the quality, safety, or legality of items listed. We are not liable for any disputes, losses, or damages arising from transactions between users. Users transact at their own risk." },
    { title: "Contact", text: "For questions about these terms, [contact our support team](mailto:support@kenyaadverts.com)." },
  ],
  "privacy": [
    { title: "Information We Collect", text: "We collect information you provide when registering (name, email, phone number), listing ads (photos, descriptions, location), and using the platform (search queries, page views). We also collect device information and IP addresses for security purposes." },
    { title: "How We Use Your Information", text: "We use your data to: provide and improve our services, display your listings to potential buyers, send notifications about your ads and account, prevent fraud and abuse, and comply with Kenyan data protection laws." },
    { title: "Information Sharing", text: "Your phone number is visible to potential buyers on your listings. We do not sell your personal data to third parties. We may share information with law enforcement when required by Kenyan law." },
    { title: "Data Security", text: "We use encryption and secure cloud infrastructure to protect your data. However, no system is 100% secure. We recommend using strong passwords and not sharing your account credentials." },
    { title: "Cookies", text: "We use cookies and local storage to remember your preferences (theme, search history) and keep you logged in. You can disable cookies in your browser, but some features may not work properly." },
    { title: "Your Rights", text: "Under Kenya's Data Protection Act 2019, you have the right to access, correct, and delete your personal data. [Contact our support team](mailto:support@kenyaadverts.com) to exercise these rights." },
  ],
  "safety-tips": [
    { title: "See it before you pay", text: "Do not send a deposit, a “booking fee” or delivery money for something you have not seen. If the seller will not let you look first, walk away." },
    { title: "Meet somewhere busy", text: "Choose a mall, a petrol station or the front of a police station, in daylight. Bring someone with you when the item is valuable." },
    { title: "Check it properly", text: "Switch on the phone, drive the car, count the cash. For land and houses, do a search at the lands office before paying anything." },
    { title: "Pay with M-Pesa, not cash", text: "M-Pesa leaves a record, and the name that appears should match the person in front of you.\nNever share your PIN. If someone shows you a payment message, check your own balance before handing over the item, because messages can be faked." },
    { title: "Scams to know", text: "- A landlord who wants a deposit before you view the house.\n- An imported phone at a very low price that needs a “shipping fee”.\n- A job that asks you to pay for registration.\n- Any investment that promises guaranteed returns." },
    { title: "Something looks wrong?", text: "Press Report on the ad, or write to [support@kenyaadverts.com](mailto:support@kenyaadverts.com). You can also read our [common questions](/faqs)." },
  ],
};

export const FAQS: { q: string; a: string }[] = [
  { q: "How do I post an ad on KenyaAdvert?", a: "Press the green Publish button at the top of any page and pick “Post a classified ad”. Choose a category, add at least three clear photos, describe the condition and what is included, set your price in shillings, then add your county, town and phone. Your ad goes live the moment you publish." },
  { q: "Is it free to post ads on KenyaAdvert?", a: "Yes. A standard ad is free in every category and every county. You pay only if you want more people to see it: a Bump, Silver or Gold boost. The current prices are on the Credits page." },
  { q: "How do I pay for a boost?", a: "Everything is paid by M-Pesa. Enter the number that should pay and a prompt comes to that phone. Type your M-Pesa PIN on the phone to approve. When the payment is confirmed the boost starts by itself." },
  { q: "What are credits?", a: "One credit is one shilling off a boost. You never need credits to post an ad. Your balance is on the Credits page." },
  { q: "How do I contact a seller?", a: "Every ad shows the ways that seller can be reached: a call, WhatsApp or chat. Calling is best for urgent things like rentals and vehicles. Chat keeps a record on KenyaAdvert in case you need it later." },
  { q: "How do I stay safe when buying or selling?", a: "Meet in a busy public place such as a mall, a petrol station or near a police post. Never pay for something you have not seen. Pay with M-Pesa rather than cash, so there is a record. Be careful with prices far below normal. The Safety tips page has the full list." },
  { q: "Can I edit, boost or delete my ad after posting?", a: "Yes. Open My ads. You can change the photos, price and description, boost the ad or delete it. Edits show at once." },
  { q: "How long does my ad stay up?", a: "A standard ad stays up until you take it down. A Silver boost runs for 7 days and a Gold boost for 14 days. After that the ad goes back to standard and stays online." },
  { q: "How do I get told when something I want is posted?", a: "Open Search alerts and type what you are looking for, for example “Toyota Probox”. Add a category or county if you like. When a matching ad is posted you get a notification on KenyaAdvert." },
  { q: "How do I report a suspicious ad?", a: "Open the ad and press Report. Choose a reason and add anything that helps. The ad comes off the site while our staff check it. The seller is not told who reported it." },
];
