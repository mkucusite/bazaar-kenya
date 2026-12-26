const photo = (id: string) => (width: number) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=70`;

/** One photo per section, never shared. Unsplash licence. */
export const CATEGORY_PHOTOS: Record<string, (width: number) => string> = {
  Electronics: photo("1498049794561-7780e7231661"),
  "Home, Garden & Kids": photo("1586023492125-27b2c045efd7"),
  Vehicles: photo("1494976388531-d1058494cdd8"),
  "Car Parts & Accessories": photo("1486262715619-67b85e0b08d3"),
  "Property Rentals & Sales": photo("1568605114967-8130f3a36994"),
  Jobs: photo("1521737604893-d14cc237f11d"),
  "Entertainment, Sports & Travel": photo("1511379938547-c1f69419868d"),
  "Commercial Supplies": photo("1586528116311-ad8dd3c8310d"),
  "Farming & Agriculture": photo("1488459716781-31db52582fe9"),
  Services: photo("1581578731548-c64695cc6952"),
  "Building Supplies": photo("1504307651254-35680f356dfd"),
  "Fashion, Health & Beauty": photo("1445205170230-053b83016050"),
};

export const DIRECTORY_PHOTOS: Record<string, (width: number) => string> = {
  "/doctors": photo("1612349317150-e413f6a5b16d"),
  "/developers": photo("1461749280684-dccba630e2f6"),
  "/wellness": photo("1600334129128-685c5582fd35"),
  "/jobs": photo("1454165804606-c3d57bc86b40"),
  "/hotels": photo("1551882547-ff40c63fe5fa"),
  "/vehicles": photo("1449965408869-eaa3f722e40d"),
  "/tours": photo("1547471080-7cc2caa01a7e"),
  "/restaurants": photo("1517248135467-4c7edcad34c4"),
  "/salons": photo("1522337360788-8b13dee7a37e"),
  "/schools": photo("1580582932707-520aed937b7b"),
  "/gyms": photo("1571902943202-507ec2618e8f"),
  "/artisans": photo("1504148455328-c376907d081c"),
  "/event-services": photo("1511795409834-ef04bbd61622"),
};

/** What each category page is about, in one line, and where else to look. */
export const CATEGORY_COPY: Record<string, { line: string; related: { to: string; label: string }[] }> = {
  Electronics: { line: "Phones, laptops, TVs, speakers and cameras, new and used.", related: [{ to: "/developers", label: "Web and app developers" }, { to: "/digital-store", label: "Digital store" }] },
  "Home, Garden & Kids": { line: "Furniture, kitchenware, baby things, toys and garden tools.", related: [{ to: "/artisans", label: "Fundis and repairs" }, { to: "/category/building-supplies", label: "Building supplies" }] },
  Vehicles: { line: "Cars, motorbikes, lorries, buses and tuktuks from owners and dealers.", related: [{ to: "/vehicles", label: "Hire a car or van" }, { to: "/category/car-parts-accessories", label: "Car parts" }] },
  "Car Parts & Accessories": { line: "Engine parts, body parts, tyres, rims, sound systems and trackers.", related: [{ to: "/category/vehicles", label: "Vehicles for sale" }, { to: "/vehicles", label: "Hire a car or van" }] },
  "Property Rentals & Sales": { line: "Bedsitters, apartments, houses, land and shops to rent or buy.", related: [{ to: "/hotels", label: "Hotels and short stays" }, { to: "/artisans", label: "Fundis and repairs" }] },
  Jobs: { line: "Full time, part time, remote and casual work.", related: [{ to: "/jobs", label: "Jobs board" }, { to: "/schools", label: "Schools and colleges" }] },
  "Entertainment, Sports & Travel": { line: "Instruments, sports gear, games and travel deals.", related: [{ to: "/tours", label: "Tours and safaris" }, { to: "/events", label: "Events" }, { to: "/gyms", label: "Gyms" }] },
  "Commercial Supplies": { line: "Office equipment, machines, wholesale stock and raw materials.", related: [{ to: "/banners/new", label: "Promote your business" }, { to: "/developers", label: "Get a website" }] },
  "Farming & Agriculture": { line: "Farm equipment, seeds, fertiliser, livestock and fresh produce.", related: [{ to: "/category/vehicles", label: "Pickups and lorries" }, { to: "/category/commercial-supplies", label: "Machines and wholesale" }] },
  Services: { line: "Repairs, transport, cleaning, IT and beauty services near you.", related: [{ to: "/services", label: "All services" }, { to: "/artisans", label: "Fundis" }, { to: "/salons", label: "Salons" }] },
  "Building Supplies": { line: "Cement, sand, roofing, plumbing, electrical and paint.", related: [{ to: "/artisans", label: "Find a fundi" }, { to: "/category/property-rentals-sales", label: "Land and houses" }] },
  "Fashion, Health & Beauty": { line: "Clothes, shoes, bags, jewellery and health products.", related: [{ to: "/salons", label: "Salons and barbers" }, { to: "/wellness", label: "Massage and wellness" }] },
};
