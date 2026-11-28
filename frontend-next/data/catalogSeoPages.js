import { SITE_URL } from "../lib/siteConfig";

const collection = (name, href, image, altText = name) => ({
  _id: `catalog-seo:${href}`,
  name,
  href,
  slug: href.split("/").filter(Boolean).at(-1),
  images: [{ url: image, altText }],
});

// Intent variants (/<topic>/<prefix>-<topic>) are kept as reachable URLs with a short,
// intent-specific intro, but they reuse the hub guide and canonicalise to the hub.
// Decision and evidence: seo-recovery/PROGRAMMATIC-PAGES-DECISION.csv (2026-11-28).
// `section` is the index of the hub content block that answers that intent.
const intents = {
  corporate: { label: "Corporate", prefix: "corporate", section: 0, lead: "employee programmes, client gifting and company events" },
  promotional: { label: "Promotional", prefix: "promotional", section: 0, lead: "campaigns, launches, exhibitions and event giveaways" },
  personalized: { label: "Personalized", prefix: "personalized", section: 1, lead: "individual names, initials or recipient details alongside the company logo" },
  bulk: { label: "Bulk", prefix: "bulk", section: 2, lead: "larger orders split across models, colours, sizes or destinations" },
  logo: { label: "Logo-Printed", prefix: "logo-printed", section: 3, lead: "reproducing an approved company logo on the product" },
};

// Each hub's copy is written for that product type. Facts about materials, sizes and
// capacities are taken from the catalogue product records (seo-recovery/data/catalog-compact.txt);
// no prices, minimum quantities, delivery times, certifications or client names are stated.
// `productSource` lists real subcategory slugs; lib/seoLanding.js may use it to show live
// products, falling back to the static `categories` cards.
const profiles = [
  {
    slug: "bags", singular: "bag", plural: "bags", intents: ["corporate", "promotional", "personalized", "bulk", "logo"],
    categories: [collection("Corporate backpacks", "/bags-and-travel/backpacks", "/assets/categories/bags.webp"), collection("Tote bags", "/bags-and-travel/tote-bags", "/assets/subcategories/bag.webp"), collection("Duffle bags", "/bags-and-travel/duffle-bags", "/assets/categories/bags-and-travel.webp"), collection("Foldable bags", "/bags-and-travel/foldable-bags", "/assets/categories/bags.webp")],
    productSource: { subcategories: ["backpacks", "tote-bags", "duffle-bags", "foldable-bags"], limit: 8 },
    related: ["welcome-kits", "bottles", "tech-gifts"],
    hub: {
      h1: "Custom Bags for Teams, Events and Travel",
      seoTitle: "Custom Corporate Bags: Backpacks, Totes and Duffles | Printkee",
      metaDescription: "Compare branded backpacks, tote, duffle and foldable bags for joining kits, events and travel, with guidance on capacity, logo placement, names and split orders.",
      intro: "A bag is one of the few corporate gifts people carry in public every day, so the choice depends on what goes inside it as much as on how the logo looks. This guide compares the backpack, tote, duffle and foldable bag ranges in the Printkee catalogue and explains how to brief a branded bag order for employees, event guests or travelling teams.",
      body: [
        "Start from the load. A laptop backpack is judged on padding, compartments and comfort on a daily commute; a tote on handle length and whether it holds event literature without sagging; a duffle on capacity and base strength for overnight trips; a foldable bag on how small it packs away. Catalogue records list polyester, nylon, Oxford fabric, cotton, canvas, jute and leatherette constructions across these ranges, and each material takes branding differently.",
        "If one bag has to serve several groups, consider splitting the order: laptop backpacks for staff who commute with a device, totes for conference delegates and duffles for sales teams on the road. A split order is usually easier to approve than a single compromise product that suits nobody fully.",
      ],
      blocks: [
        { heading: "How companies use branded bags", body: "Onboarding is a common use, where a backpack becomes the container for the rest of a joining kit. Conferences and trade shows lean on totes because delegates need something to carry brochures and notebooks in. Offsites, sports days and incentive trips suit duffles. Foldable bags work as store-launch or retail giveaways because they fit into a pocket or handbag after use." },
        { heading: "Individual names or one shared logo on bags", body: "Most bag orders carry one company logo on the front panel or flap, which keeps every bag identical and simplifies packing. Names or initials suit smaller groups such as leadership teams or award winners, and need a separate, spell-checked list mapped to each bag. A name usually works better on a small secondary position, such as a strap tag or pocket, than on the main panel; ask whether your chosen bag can take a second branding position." },
        { heading: "Planning a split or high-volume bag order", body: "Break the order down by model and colour rather than giving one total, for example grey laptop backpacks for one office and black totes for an event. Note the delivery address for each group, whether other kit items should be packed inside the bags, and the date the bags must be in hand. Bags are bulky, so check storage space and carton handling at the receiving end early." },
        { heading: "Logo placement on bag panels", body: "The usable area depends on the panel: a flat front pocket, a tote's broad face or a duffle's side panel each allow different artwork sizes, while padded panels, seams and zips interrupt the surface. Coarse weaves such as jute and canvas suit bold, simple logos better than fine lines or small text, and dark bags need a light or contrasting logo colour. Share a vector logo and your preferred position; feasibility is confirmed against the selected bag at the artwork stage." },
      ],
      faqs: [
        { question: "Which bag works best for employees who carry a laptop?", answer: "Look at the backpack range first; several catalogue backpacks are listed for 15.6-inch laptops. Check the product record for the laptop size and compartments before shortlisting, because laptop dimensions vary by model." },
        { question: "Are tote bags or backpacks better for a conference?", answer: "Totes are usually the practical choice for delegates carrying brochures and a notebook for a day. Backpacks suit longer programmes or attendees who travel with a laptop. What delegates will actually carry should decide it." },
        { question: "Can one order include different bag styles and colours?", answer: "Yes. List the quantity for each style and colour separately so availability and branding can be checked line by line." },
        { question: "Will a detailed logo print clearly on a jute or canvas bag?", answer: "Coarse weaves soften fine detail. A simplified or single-colour version of the logo is often clearer on these materials, and the artwork review will advise for the bag you choose." },
      ],
    },
  },
  {
    slug: "bottles", singular: "bottle", plural: "bottles", intents: ["corporate", "promotional", "personalized", "bulk", "logo"],
    categories: [collection("Sipper bottles", "/drink-ware/sipper", "/assets/categories/drinkware.webp"), collection("Bamboo bottles", "/drink-ware/bamboo-bottle", "/assets/categories/drink-ware.webp"), collection("Coffee mugs", "/drink-ware/coffee-mug", "/assets/categories/drinkware.webp")],
    productSource: { subcategories: ["sipper", "bamboo-bottle"], limit: 8 },
    related: ["mugs", "welcome-kits", "eco-friendly-gifts"],
    hub: {
      h1: "Branded Bottles for Offices, Events and Gift Kits",
      seoTitle: "Branded Water Bottles and Sippers for Business | Printkee",
      metaDescription: "Compare sipper, insulated and bamboo bottles for employee kits and events, with advice on capacity, lids, printing on curved surfaces, names and multi-variant orders.",
      intro: "Bottles are used daily at desks, in gyms and on commutes, which makes them a steady carrier for a company logo. This guide compares the sipper and bamboo bottle ranges in the catalogue and sets out what to decide before asking for a quotation: capacity, body material, lid style, and how a logo or name will sit on a curved surface.",
      body: [
        "Catalogue bottle records list steel, aluminium, plastic and bamboo-finish options, including double-wall, vacuum and infuser formats. Compare the capacity and construction stated for each shortlisted product. Confirm temperature suitability, food-contact documentation and any safety claims before choosing bottles for beverages; a name or photograph alone cannot verify those properties.",
        "Bottles rarely travel alone in corporate gifting. They often sit in a joining kit beside a notebook and pen, or in a year-end hamper. If the bottle is part of a set, tell us the other items so the box insert, colours and branding style can be matched.",
      ],
      blocks: [
        { heading: "Where bottles fit in a gifting plan", body: "Wellness drives, sports days, marathons and offsites call for light sippers that are easy to carry. Joining kits and client desks suit steel or bamboo-finish bottles that look tidy on a table. For field teams who spend the day travelling, a secure lid and a body that fits a bag's side pocket matter more than appearance." },
        { heading: "Printing names on bottles or keeping one logo", body: "A single logo keeps every bottle interchangeable, which helps when recipients are not yet confirmed. A name on each bottle makes it easy to tell apart in a shared pantry or at a sports event, but it turns the order into a matched list: every name must be checked and each bottle packed for the right person. Names usually sit on the side opposite the logo or just below it." },
        { heading: "Ordering several capacities or colours", body: "Separate the requirement by model, capacity and colour, for example one quantity of 750 ml steel sippers and another of 500 ml insulated bottles. Say whether each bottle should be individually boxed, packed into kits or delivered loose in cartons to an event venue, and mention a short delivery window or several destinations at the enquiry stage." },
        { heading: "Logos on curved and mixed-material bottles", body: "A bottle body is a cylinder, so a wide logo wraps around the curve and may be partly out of view from the front. Compact or stacked versions of a logo tend to read better. Bamboo panels, matte coatings and polished steel each take branding differently, and the areas near the lid and base are usually unsuitable. The method and maximum logo size are confirmed against the bottle you select." },
      ],
      faqs: [
        { question: "Which bottle should we choose for hot drinks?", answer: "Look at the double-wall, vacuum and thermos-style records in the sipper and bamboo ranges and check each record for its stated insulation. Do not choose a single-wall bottle for hot drinks without that confirmation." },
        { question: "Can each bottle carry a different employee name?", answer: "Name personalisation can be requested where the bottle and branding method allow it. Supply a checked name list in a spreadsheet and confirm spellings before artwork approval." },
        { question: "Can bamboo bottles be described as an eco-friendly gift?", answer: "The bamboo range combines bamboo with stainless steel parts, as listed on each record. Describe the materials as recorded and avoid wider environmental claims unless the product evidence supports them." },
        { question: "Can bottles be packed with other items as a gift set?", answer: "Yes. Share the full component list, such as a notebook and pen, so packing and presentation can be reviewed together." },
      ],
    },
  },
  {
    slug: "shirts", singular: "shirt", plural: "shirts", intents: ["corporate", "promotional", "personalized", "bulk", "logo"],
    categories: [collection("Corporate formal shirts", "/apparel-and-accessories/corporate-shirts", "/assets/subcategories/corporateshirt.webp"), collection("Polo T-shirts", "/apparel-and-accessories/polo-t-shirts", "/assets/subcategories/polotshirt.webp"), collection("Ties", "/apparel-and-accessories/ties", "/assets/subcategories/tie.webp")],
    productSource: { subcategories: ["corporate-shirts", "polo-t-shirts", "ties"], limit: 8 },
    related: ["winter-wear", "caps"],
    hub: {
      h1: "Corporate Shirts and Polos for Teams and Uniforms",
      seoTitle: "Corporate Shirts, Polos and Ties with Logo | Printkee",
      metaDescription: "Plan branded formal shirts, polo T-shirts and ties for staff uniforms and events, with guidance on size schedules, embroidery placement, names and repeat orders.",
      intro: "Shirts are worn, not just received, so fit, fabric and a correct size mix matter more here than with most corporate merchandise. This guide covers formal corporate shirts, polo T-shirts and ties from the apparel catalogue and explains how to plan a uniform or event-wear order that arrives in the right sizes with the right branding.",
      body: [
        "Formal shirts suit front-office staff, client-facing teams and events with a business dress code. Polo T-shirts are the usual choice for field teams, exhibitions, sports days and casual Fridays. The catalogue lists formal shirts in cotton and cotton blends and polos in cotton blends and dri-fit knits, in sizes S to XXL; these fabrics behave differently in heat and through repeated washing, so think about where and how often the garment will be worn.",
        "Ties can complete a formal uniform or work as a separate gift. The tie range includes silk, silk blend, polyester and cotton-blend options, as well as a boxed tie gift set.",
      ],
      blocks: [
        { heading: "How organisations use branded shirts", body: "Typical uses are uniforms for reception, retail and service teams, matching polos for exhibition stands and product launches, and team shirts for offsites or sports events. Uniform programmes are re-ordered as people join, so continuity of fabric and colour is a genuine consideration, unlike a one-time event shirt." },
        { heading: "Names on shirts versus a single company logo", body: "A chest logo is standard across a team. Names, designations or employee numbers suit customer-facing roles where staff should be identifiable, but each shirt then belongs to one person in one size. Build a single list pairing every name with a size and location, and have team leads check it before artwork approval." },
        { heading: "Building the size schedule for a team order", body: "Ask employees for their size instead of estimating, and record it by style, colour and size, for example navy formal shirts by size and white polos by size. Keep men's and women's fits on separate lines if both are needed, and note the delivery office for each team. Add spare sizes for new joiners only if they will be used." },
        { heading: "Logo placement and fabric on shirts", body: "Left chest, sleeve and upper back are the usual branding positions. Embroidery generally suits formal shirts and firm polo knits, though very fine lettering may need simplifying. Dri-fit and textured knits can affect how a print sits. Share the logo in vector format with brand colours, and the stitch or print method is confirmed for the selected garment during artwork review." },
      ],
      faqs: [
        { question: "Should our staff wear formal shirts or polos?", answer: "Choose by role and setting: formal shirts for business-dress, client-facing environments and polos for active, outdoor or event work. Some teams order both, one for daily wear and one for events." },
        { question: "Which sizes are available?", answer: "The corporate shirt and polo records in the catalogue list sizes S to XXL. Check the product record and confirm availability for each size in your schedule." },
        { question: "Can we re-order the same shirt later for new joiners?", answer: "Mention repeat ordering in your enquiry so continuity of fabric and colour can be discussed. It cannot be promised in advance for every product." },
        { question: "Can each shirt carry the wearer's name?", answer: "Names can be requested where the garment and branding method allow. Supply each name with its size and approve the spellings before production." },
      ],
    },
  },
  {
    slug: "welcome-kits", singular: "welcome kit", plural: "welcome kits", intents: ["corporate", "personalized", "bulk", "logo"],
    categories: [collection("Employee welcome kits", "/collection/welcome-kits", "/assets/categories/collection.webp"), collection("Notebooks and diaries", "/office-and-writing/notebooks-and-diary-sets", "/assets/categories/officewriting.webp"), collection("Drinkware", "/drink-ware", "/assets/categories/drink-ware.webp"), collection("Technology accessories", "/technology-accessories", "/assets/categories/technology.webp")],
    productSource: { subcategories: ["welcome-kits", "notebooks-and-diary-sets"], limit: 8 },
    related: ["notebooks-diaries", "bottles", "bags"],
    hub: {
      h1: "Employee Welcome Kits for Joining and Onboarding",
      seoTitle: "Employee Welcome Kits for Onboarding | Printkee",
      metaDescription: "Plan employee welcome kits around the joining journey: item mix, names, insert cards, kit tiers, batches and consistent branding across several products.",
      intro: "A welcome kit is a set of decisions rather than a single product: which items go in, who receives which version, how each person's name appears and how kits reach people in different cities. This guide links the welcome kit collection with the notebook, drinkware and technology ranges commonly used inside kits, and explains how to brief a kit programme.",
      body: [
        "The catalogue's welcome kit range includes basic, essential, premium, executive and eco-material kits. Many companies use one of these as a starting point and then swap or add items, for example a bottle from the drinkware range or a power bank from technology accessories. Each component is checked separately for availability and branding.",
        "Think about the first day from the new joiner's side: something useful at the desk, something that carries the company's identity and a short welcome note. A kit that is used every day after joining does more for the employer brand than a larger box of items that are put away.",
      ],
      blocks: [
        { heading: "How companies run welcome kit programmes", body: "Some HR teams send kits in monthly batches to each cohort of joiners; others order stock for the year and dispatch as people join. Remote hires need the kit couriered to a home address, while office joiners can collect it at reception. Client onboarding and partner welcome boxes follow the same logic but usually leave out internal items such as ID lanyards." },
        { heading: "Personalising kits with joiners' names", body: "A name on the notebook cover, the bottle or a printed welcome card makes the kit feel prepared for that person. It also ties each kit to one joiner, so it cannot be reassigned if a start date changes. A practical middle path is a shared logo on every item with the joiner's name only on the card or on one hero item." },
        { heading: "Planning kits in tiers or batches", body: "If interns, staff and senior leaders receive different kits, define each tier separately with its item list and quantity. List mandatory items, optional items, insert card copy, packing format and destinations. Spreading a yearly programme across batches lets you confirm availability and adjust items between batches." },
        { heading: "Branding several products consistently", body: "A logo sits differently on fabric, steel, paper and plastic, so the same mark can look different across one kit. Provide a single master logo in vector format, the brand colours and any light or dark versions, and decide which item carries the most prominent branding. The box lid or sleeve can also be branded where the selected packing allows." },
      ],
      faqs: [
        { question: "What do welcome kits usually contain?", answer: "Common items are a notebook and pen, a bottle or mug, a bag and a desk or technology accessory. The catalogue kits are starting points, and you can ask to swap items from other ranges." },
        { question: "Can kits be sent to remote employees' homes?", answer: "Mention home delivery and the number of addresses in your enquiry. Individual dispatch and the details needed for it are confirmed at quotation." },
        { question: "Can each kit include the joiner's name?", answer: "Name personalisation can be requested on suitable items or on an insert card. Share a checked list that maps each name to a kit tier and delivery address." },
        { question: "Can different teams receive different kits?", answer: "Yes. Define each kit version with its own item list and quantity so each can be costed and checked separately." },
      ],
    },
  },
  {
    slug: "mugs", singular: "mug", plural: "mugs", intents: ["corporate", "promotional", "personalized", "bulk", "logo"],
    categories: [collection("Coffee mugs", "/drink-ware/coffee-mug", "/assets/categories/drinkware.webp"), collection("Ceramic mugs", "/drink-ware/ceramic-mug", "/assets/categories/drink-ware.webp"), collection("Sipper bottles", "/drink-ware/sipper", "/assets/categories/drinkware.webp")],
    productSource: { subcategories: ["coffee-mug", "ceramic-mug"], limit: 8 },
    related: ["bottles", "welcome-kits"],
    hub: {
      h1: "Corporate Mugs in Ceramic, Steel and Travel Styles",
      seoTitle: "Corporate Mugs with Logo: Ceramic and Steel | Printkee",
      metaDescription: "Compare ceramic, stainless steel and insulated mugs for offices, client gifting and events, with advice on lids, logo position, names and mixed mug orders.",
      intro: "A mug can sit on a desk for years if it is the right size and easy to wash, which makes it one of the longest-lived pieces of branded merchandise. This guide compares the ceramic and coffee mug ranges in the catalogue, from classic ceramic mugs to stainless steel, double-wall and spill-resistant suction mugs, and explains how to plan a mug order.",
      body: [
        "Ceramic mugs, listed at 325 to 350 ml in the catalogue, suit office pantries and desk use and give a smooth surface for printing. Stainless steel and double-wall mugs, listed from 350 ml to 660 ml, suit people who carry a drink between rooms or keep it on the desk for longer. Mugs with lids or suction bases are aimed at commuters and busy desks. Check each record for capacity and lid details.",
        "Mugs also pair naturally with coffee, tea or snacks in festive hampers, and with a notebook in a desk set. Tell us if the mug will be presented in a box with other items.",
      ],
      blocks: [
        { heading: "Where corporate mugs are used", body: "Offices order mugs to stock pantries and meeting rooms with branded crockery; HR uses them in joining kits and work-anniversary gifts; marketing teams hand them out at client meetings and events. A ceramic mug suits a fixed desk, whereas a steel mug with a lid travels better for field and hybrid staff." },
        { heading: "Names on mugs or the company logo", body: "Mugs are among the easier items to personalise because the print area is broad, and people like being able to find their own mug in a shared kitchen. Names do require a checked list and matched packing. For large audiences or unknown recipients, keep one shared design." },
        { heading: "Planning a mug order across styles", body: "State quantities for each style, colour and capacity separately, for instance white ceramic mugs for the pantry and black steel mugs for the sales team. Ceramic is breakable, so mention the delivery route and whether individual boxes are needed; packing for courier dispatch differs from bulk delivery to one office." },
        { heading: "Artwork on ceramic and steel surfaces", body: "A mug's surface curves away from the handle, so a logo is normally placed on one or both sides rather than wrapped fully around. Full-wrap artwork needs a design prepared for the mug's dimensions. Colour-inside and matte ceramic mugs and steel bodies each limit which branding methods apply, and this is confirmed against the selected mug." },
      ],
      faqs: [
        { question: "Are ceramic or steel mugs better for an office?", answer: "Ceramic suits fixed desks and pantry use and gives a broad printing surface. Steel or double-wall mugs suit staff who move around or want a lid; check the record for capacity and lid type." },
        { question: "Can our logo be printed on both sides of a mug?", answer: "Two-sided branding can be requested on many mugs. Feasibility depends on the mug's shape, handle position and the branding method for that product." },
        { question: "Can mugs be couriered to individual employees?", answer: "Mention individual dispatch in your enquiry so packing suitable for breakable items is planned at quotation." },
        { question: "Can mugs be combined with coffee or snacks as a gift?", answer: "Mugs can be requested as part of a gift set. Share the other components so presentation and packing can be reviewed together." },
      ],
    },
  },
  {
    slug: "caps", singular: "cap", plural: "caps", intents: ["promotional", "personalized", "bulk", "logo"],
    categories: [collection("Custom caps", "/apparel-and-accessories/caps", "/assets/subcategories/cap.webp"), collection("Promotional hats", "/apparel-and-accessories/hats", "/assets/subcategories/hats.webp"), collection("Apparel and accessories", "/apparel-and-accessories", "/assets/categories/apparel.webp")],
    productSource: { subcategories: ["caps", "hats"], limit: 8 },
    related: ["shirts", "winter-wear"],
    hub: {
      h1: "Custom Caps and Hats for Events and Outdoor Teams",
      seoTitle: "Custom Caps and Hats with Logo for Events | Printkee",
      metaDescription: "Compare branded caps and hats for events, sports days, field teams and campaigns, with advice on cap styles, embroidery on curved panels, names and colour splits.",
      intro: "Caps are chosen for visibility: a team in matching caps is easy to spot at a marathon, an outdoor activation or a site visit. This guide covers the cotton baseball caps and the wider hat range in the apparel catalogue, including trucker, visor, bucket and beanie styles, and explains what to settle before ordering branded headwear.",
      body: [
        "The catalogue's baseball caps are listed in 100% cotton across a wide colour range in free size, while the hat range adds styles such as mesh-back trucker hats, sports visors, reversible bucket hats and knit beanies. Sun, sweat and season should drive the choice: a visor or mesh trucker for summer outdoor events, a beanie for winter campaigns.",
        "Caps are often worn with a team T-shirt or polo. If you are ordering both, choose the colours together so the cap and garment work as one outfit.",
      ],
      blocks: [
        { heading: "How caps are used by companies", body: "Typical uses include marathons and cycling events, cricket or football tournaments, dealer meets, roadshows and outdoor promotions, and site or field teams who work in the sun. In these settings a cap is part of the uniform as much as a gift, so it has to be comfortable for a full day outdoors." },
        { heading: "Names or numbers versus one logo on caps", body: "Front-panel logos are the norm. A name or number on the side or back helps at sports events where players need to be identified. Because most caps are free size or adjustable, personalisation does not need a size list, but each named cap still has to be matched to its wearer." },
        { heading: "Planning a cap order with colour splits", body: "Event teams often want separate colours for volunteers, staff and participants. List each colour with its quantity and note any style difference, such as visors for one group. Confirm the date the caps are needed at the venue, because events run to a fixed date." },
        { heading: "Branding on curved cap panels", body: "The front of a structured cap curves and many styles have a centre seam, which limits logo width and fine detail. Embroidery is widely used on caps, and small text inside a logo may need simplifying. Mesh backs and knit beanies offer less flat area. Share the logo and preferred position, and the method is confirmed for the cap you choose." },
      ],
      faqs: [
        { question: "Do caps come in different sizes?", answer: "The baseball caps in the catalogue are listed as free size, and several hats are adjustable or one size. Some hat styles are listed in S to XL, so check the record for the style you select." },
        { question: "Which cap suits a summer outdoor event?", answer: "Lighter styles such as visors or mesh-back trucker hats are worth considering for heat. The final choice depends on the event and the colours you need." },
        { question: "Can a detailed logo be embroidered on a cap?", answer: "Fine detail and small text may not reproduce well on a curved panel. A simplified or single-colour version is often clearer; the artwork review will advise." },
        { question: "Can we order several cap colours in one enquiry?", answer: "Yes. List each colour with its quantity so availability can be checked line by line." },
      ],
    },
  },
  {
    slug: "notebooks-diaries", singular: "notebook or diary", plural: "notebooks and diaries", intents: ["corporate", "personalized", "bulk", "logo"],
    categories: [collection("Notebooks and diary sets", "/office-and-writing/notebooks-and-diary-sets", "/assets/categories/officewriting.webp"), collection("Pen and writing sets", "/office-and-writing/pen-and-writing-set", "/assets/categories/office-and-writing.webp"), collection("Cork desk accessories", "/eco-products/cork-desk-top-accessories", "/assets/categories/ecoproducts.webp")],
    productSource: { subcategories: ["notebooks-and-diary-sets", "cork-desk-top-accessories"], limit: 8 },
    related: ["pens", "office-stationery", "welcome-kits"],
    hub: {
      h1: "Corporate Notebooks and Diaries for Teams and Clients",
      seoTitle: "Corporate Notebooks and Diaries with Logo | Printkee",
      metaDescription: "Compare branded notebooks, executive diaries and diary gift sets, with guidance on cover materials, debossed logos, names on covers, dated diaries and split orders.",
      intro: "Notebooks and diaries are opened in meetings, on desks and at client sites, so the cover is seen often and the paper is used daily. This guide covers the notebook and diary sets in the office and writing catalogue, alongside pen sets and cork desk accessories, and explains how to plan an order for staff, training batches or year-start gifting.",
      body: [
        "The catalogue lists A5 formats with PU hardcover, PU leather, hardbound, spiral-bound cardboard and cork covers, plus a notebook and diary gift set. A spiral notebook is practical for training sessions and workshops; a hardcover or PU leather diary suits managers and client gifts; a cork-covered notebook offers a natural-material look. Ruling, page count and binding should be checked on each product record.",
        "Year-start gifting is the peak period for diaries. Decide early whether you need a dated diary for a specific year or an undated notebook that stays useful whenever it is given, because dated stock is tied to the calendar.",
      ],
      blocks: [
        { heading: "How teams use branded notebooks", body: "Training and induction programmes hand a notebook to every participant; sales teams take them to client meetings; leadership offsites and board meetings often use a better-finished diary. For clients and channel partners, a diary with a pen in a presentation box is a common year-end or New Year gift." },
        { heading: "Names on covers or a common logo", body: "A debossed or printed name on the cover gives a personal touch for senior staff or client gifting. For large training batches one shared logo is more practical, because notebooks can be handed out without matching. If you want both, the logo usually sits centrally and the name in a lower corner." },
        { heading: "Planning notebooks in several formats", body: "Split the requirement by format and cover, for example spiral notebooks for a training batch and PU diaries with pens for managers. State whether pens, boxes or insert cards are needed and the date the stock must reach each office." },
        { heading: "Logo methods for notebook covers", body: "The cover material decides the method: PU and leather-finish covers suit debossing or embossing, which gives a tone-on-tone mark without ink, while printed covers allow full colour. Cork and textured covers show fine lines less clearly. Elastic bands, clasps and pen loops take up cover space, so check the clear area available for the logo." },
      ],
      faqs: [
        { question: "Should we order dated diaries or undated notebooks?", answer: "Choose a dated diary only if recipients will use it for that year's planning. An undated notebook stays useful whenever it is given. Confirm the formats available for the product you choose." },
        { question: "Can our logo be debossed rather than printed?", answer: "Debossing or embossing can be requested on suitable covers such as PU or leather-finish materials. The method is confirmed for the selected notebook during artwork review." },
        { question: "Can notebooks be supplied with a matching pen?", answer: "Yes. Pair notebooks with pens from the writing range or choose a diary gift set, and share the pairing so packing can be planned." },
        { question: "Can each diary carry the recipient's name?", answer: "Name personalisation can be requested on suitable covers. Provide a spell-checked list and approve the proof before production." },
      ],
    },
  },
  {
    slug: "pens", singular: "pen", plural: "pens and writing sets", intents: ["corporate", "promotional", "bulk", "logo"],
    categories: [collection("Pens and writing sets", "/office-and-writing/pen-and-writing-set", "/assets/categories/officewriting.webp"), collection("Notebooks and diaries", "/office-and-writing/notebooks-and-diary-sets", "/assets/categories/office-and-writing.webp"), collection("Office and writing", "/office-and-writing", "/assets/categories/officewriting.webp")],
    productSource: { subcategories: ["pen-and-writing-set"], limit: 8 },
    related: ["notebooks-diaries", "office-stationery"],
    hub: {
      h1: "Branded Pens and Writing Sets for Business Use",
      seoTitle: "Logo Pens and Executive Writing Sets | Printkee",
      metaDescription: "Compare logo pens, metal ball pens and executive writing sets for offices, events and gifting, with advice on engraving or printing, barrel space and mixed orders.",
      intro: "Pens are often the most widely handed-out branded item in an organisation: they sit on reception desks, go into training kits and conference bags, and appear in executive gift boxes. This guide compares the pen and writing set range, from plastic ball and gel pens to metal pens, a stylus pen and boxed executive sets, and explains how to brief a pen order.",
      body: [
        "Plastic ball and gel pens suit high-volume handouts at events and training. Metal pens, including a dual stylus ball pen, feel more substantial and suit client meetings and kits. Boxed sets in metal and PU are intended for gifting. Writing type, refill and finish differ by model and should be confirmed on each record.",
        "At the premium end a pen is rarely the whole gift; it is paired with a notebook or diary. At the volume end the pen is the whole giveaway, so the choice of pen matters more than its packing.",
      ],
      blocks: [
        { heading: "How companies hand out branded pens", body: "Reception desks, meeting rooms, hotel and conference rooms, training halls and exhibition counters are typical places for volume pens. Executive pens and sets go to clients, board members and long-service awardees. Deciding which of these audiences the order is for usually settles the model." },
        { heading: "Engraved names or a shared logo on pens", body: "Engraving a name on a metal pen makes a personal gift for a small group such as senior leaders or award recipients. For handouts names make little sense, and a shared logo keeps every pen identical. Named pens need a checked list and individual packing so each reaches the right person." },
        { heading: "Ordering several pen models together", body: "Many companies order a volume pen for events and a smaller quantity of metal pens or sets for clients in the same enquiry. List each model and colour with its quantity, and state the packing: loose in bulk, individually sleeved or boxed." },
        { heading: "Fitting a logo on a pen barrel or clip", body: "A barrel or clip offers a narrow, curved area, so long logos and taglines may need a horizontal or simplified version. Laser engraving on metal gives a tone-on-tone mark, while printing allows colour on plastic and coated barrels. The premium metal ball pen record lists laser engraving and printing as branding options; for other models the method is confirmed at quotation." },
      ],
      faqs: [
        { question: "Should our logo be engraved or printed?", answer: "Engraving suits metal barrels and gives a subtle, lasting mark; printing suits plastic or coated pens and allows colour. The option depends on the pen you choose." },
        { question: "Will a full logo with tagline fit on a pen?", answer: "Usually only a short logo fits well on a barrel or clip. A simplified version without the tagline is often clearer." },
        { question: "Can pens be ordered together with notebooks?", answer: "Yes. Pens can be paired with notebooks or diaries from the catalogue, or you can choose a boxed writing set." },
        { question: "Is there a fixed quantity for logo pens?", answer: "No fixed quantity is stated here. Quantities, pricing and timing are confirmed for the chosen pen at quotation." },
      ],
    },
  },
  {
    slug: "keychains", singular: "keychain", plural: "keychains", intents: ["corporate", "promotional", "personalized", "bulk", "logo"],
    categories: [collection("Custom keychains", "/collection/keychains", "/assets/categories/collection.webp"), collection("Welcome kits", "/collection/welcome-kits", "/assets/categories/collections.webp"), collection("Promotional collection", "/collection", "/assets/categories/collection.webp")],
    productSource: { subcategories: ["keychains"], limit: 8 },
    related: ["welcome-kits", "awards-trophies"],
    hub: {
      h1: "Custom Keychains for Giveaways, Handovers and Kits",
      seoTitle: "Custom Logo Keychains: Metal, Acrylic and More | Printkee",
      metaDescription: "Compare metal, PU leather, acrylic, bamboo, carabiner and LED keychains for giveaways, key handovers and kits, with advice on small logo areas and names.",
      intro: "Keychains are small and light and stay in a pocket or bag every day, which is why they work as event giveaways, kit add-ons and customer handover gifts. This guide compares the keychain collection, which includes metal, PU leather, acrylic, bamboo, carabiner and LED light styles, and explains how to brief a keychain order.",
      body: [
        "Metal and carabiner keychains feel durable and suit occasions where a key is handed to a customer, such as a vehicle delivery or a property possession. Acrylic printed keychains can carry full-colour artwork and individual names. PU leather keychains give a more formal presentation, bamboo offers a natural-material look and an LED keychain adds a small practical light.",
        "Because keychains weigh very little, they can be added to welcome kits, hampers or mailers without much change to the packing or courier size.",
      ],
      blocks: [
        { heading: "How businesses use keychains", body: "Vehicle dealers and property developers hand over keys on a branded keychain; hotels and co-working spaces use them for room or locker keys; marketing teams use them as counter or stall giveaways; HR adds them to joining kits. Each setting points to a different material and shape." },
        { heading: "Custom names or one logo on keychains", body: "Acrylic and name-style keychains lend themselves to individual names or initials, which suits team gifts and events with a known participant list. For anonymous giveaways a common logo on every piece is simpler. Named keychains need a checked list and individual bagging." },
        { heading: "Planning a mixed keychain order", body: "If you want, for example, metal keychains for customers and acrylic ones for an event, list each style with its quantity and colour. State whether each keychain should be individually packed, mounted on a card or packed inside another kit." },
        { heading: "Fitting a logo on a small surface", body: "Keychain faces are small, so logos with fine text or many elements lose clarity; a compact mark or monogram works best. Metal and bamboo suit engraving, acrylic suits colour printing and leatherette suits debossing. The usable area and method are confirmed for the selected keychain." },
      ],
      faqs: [
        { question: "Which keychain suits a customer key handover?", answer: "Metal, carabiner and PU leather styles are the usual choice where the keychain will carry a key in daily use. Check the record for material and attachment style." },
        { question: "Can each keychain show a different name?", answer: "Acrylic and name-style keychains are suited to individual names. Supply a checked list and confirm spellings before production." },
        { question: "Will our full logo fit on a keychain?", answer: "The face is small, so a compact version of the logo or a monogram is usually clearer than the full lock-up with tagline." },
        { question: "Can keychains be added to a welcome kit or hamper?", answer: "Yes. Share the other kit items so the keychain can be packed with them." },
      ],
    },
  },
  {
    slug: "tech-gifts", singular: "technology gift", plural: "technology gifts", intents: ["corporate", "promotional", "bulk", "logo"],
    categories: [collection("Power banks", "/technology-accessories/power-banks", "/assets/categories/technology.webp"), collection("Wireless chargers", "/technology-accessories/wireless-charging", "/assets/categories/technology-accessories.webp"), collection("Computer accessories", "/technology-accessories/computer-accessories", "/assets/categories/technology.webp"), collection("Desktop and mousepads", "/technology-accessories/desktop-and-mousepad", "/assets/categories/technology-accessories.webp")],
    productSource: { subcategories: ["power-banks", "wireless-charging", "computer-accessories", "desktop-and-mousepad"], limit: 8 },
    related: ["welcome-kits", "bags", "office-stationery"],
    hub: {
      h1: "Branded Tech Gifts and Desk Accessories",
      seoTitle: "Branded Power Banks, Chargers and Tech Gifts | Printkee",
      metaDescription: "Compare branded power banks, wireless chargers, mice, keyboards and mouse pads, with advice on device compatibility, specifications, logo areas and mixed tech orders.",
      intro: "Technology gifts are judged on whether they work with the recipient's devices, so the specification comes before the appearance. This guide brings together the power bank, wireless charging, computer accessory and mouse pad ranges in the catalogue and explains how to check suitability and brief a branded tech order.",
      body: [
        "Catalogue records list power banks from a 5,000 mAh pocket model to 20,000 mAh, including wireless and solar-panel versions; wireless chargers in pad, stand, three-device dock, magnetic and wood-finish forms; wired, wireless and Bluetooth mice and keyboards; and desk mats and mouse pads in several sizes. Capacity, ports, connectivity and compatibility should be read from each record and confirmed before ordering, never assumed from a name.",
        "For hybrid and remote teams, desk items such as a wireless mouse, keyboard or large desk mat are used every working day. For travelling sales and service teams, a power bank tends to be more useful.",
      ],
      blocks: [
        { heading: "Matching tech gifts to how people work", body: "Desk-based and hybrid staff get daily use from mice, keyboards, mouse pads and charging stands. Field teams and frequent travellers benefit from power banks. Wireless chargers suit offices where people already use compatible phones. Conferences and launches often choose a single gadget for every attendee to keep the handout simple." },
        { heading: "Personalising technology items", body: "Most tech gifts carry one company logo because the products are uniform and often given to large groups. Names can be considered for smaller groups on items with a flat face, such as mouse pads or power banks, but each named item then needs a matched list." },
        { heading: "Planning a tech order across models", body: "List each model with its quantity and colour, for example slim power banks for field staff and wireless chargers for managers. Note any compatibility you need, such as phones that support wireless charging, and whether items should be boxed individually or packed into kits." },
        { heading: "Logo areas on electronics", body: "Buttons, ports, charging surfaces and indicator lights limit where a logo can go. A power bank's flat face or a charging pad's top is the usual position, and mouse pads and desk mats offer the largest print area. Rubberised and glossy finishes affect which method can be used. The area and method are confirmed for each item." },
      ],
      faqs: [
        { question: "Will a wireless charger work with our team's phones?", answer: "Check the product record for the charging standard and compare it with your team's phone models. Not every phone supports wireless charging." },
        { question: "Which power bank capacity should we choose?", answer: "Catalogue models range from a 5,000 mAh pocket size to 20,000 mAh. Smaller units suit giveaways and light top-ups; larger ones suit people who travel all day. Confirm the specification on the record." },
        { question: "Which tech item gives the largest logo area?", answer: "Mouse pads and desk mats offer the most printable surface. Electronic devices have smaller areas because of buttons, ports and charging zones." },
        { question: "Can we order several tech products together?", answer: "Yes. List each product and quantity separately so specification, availability and branding can be checked for each line." },
      ],
    },
  },
  {
    slug: "eco-friendly-gifts", singular: "eco-conscious gift", plural: "eco-friendly gifts", intents: ["corporate", "promotional", "bulk"],
    categories: [collection("Cork corporate gift combos", "/eco-products/cork-corporate-gifting-combo", "/assets/categories/ecoproducts.webp"), collection("Cork gift boxes", "/eco-products/cork-premium-gift-boxes", "/assets/subcategories/box.webp"), collection("Cork desk accessories", "/eco-products/cork-desk-top-accessories", "/assets/categories/eco-products.webp"), collection("Cork laptop bags and wallets", "/eco-products/cork-laptop-bag-and-wallet", "/assets/categories/ecoproducts.webp")],
    productSource: { subcategories: ["cork-corporate-gifting-combo", "cork-premium-gift-boxes", "cork-desk-top-accessories", "cork-laptop-bag-and-wallet"], limit: 8 },
    related: ["bottles", "notebooks-diaries"],
    hub: {
      h1: "Eco-Friendly Corporate Gifts in Cork and Natural Materials",
      seoTitle: "Cork Corporate Gifts and Natural-Material Gifting | Printkee",
      metaDescription: "Compare cork gift combos, gift boxes, desk accessories, wallets and laptop bags, with material-first guidance for natural-material gifting and honest product claims.",
      intro: "Companies looking for eco-friendly gifts usually want products made from natural materials, and they want to describe them honestly. This guide focuses on the cork range in the catalogue, which spans gifting combos, gift boxes, desk accessories, wallets and laptop bags, and explains how to choose and describe these gifts accurately.",
      body: [
        "Cork product records list natural cork as the main material, sometimes combined with cardboard, paper, metal, leather or fabric. That matters: a cork wallet with leather parts or a cork box with cardboard is not a single-material product. When you present the gift to employees or clients, describe the materials as recorded rather than using broad terms such as biodegradable or carbon neutral, which need specific evidence.",
        "Cork has a distinctive grain and a soft, warm feel that suits desk items, diaries, coasters and boxes. Other natural-finish options elsewhere in the catalogue include bamboo bottles and a bamboo keychain.",
      ],
      blocks: [
        { heading: "Where natural-material gifts fit", body: "Sustainability weeks, World Environment Day programmes, CSR events, client gifting for organisations with stated environmental goals and conferences that are moving away from plastic giveaways are common occasions. In each case the audience is likely to read the material label, so accuracy matters." },
        { heading: "Names or a shared logo on cork items", body: "Cork can take a name or initials on items such as diaries, card holders and wallets, which suits leadership or client gifts. Combos and gift boxes for wider groups normally carry one shared logo. Names need a checked list matched to each recipient." },
        { heading: "Planning a cork gifting order", body: "A combo lets you order one assembled set. Alternatively, choose individual items, such as a diary, a pen holder and coasters, and request them packed together in a cork gift box. List each item with its quantity and say whether the combination or the individual items take priority if one is unavailable." },
        { heading: "Branding natural surfaces without overclaiming", body: "Cork grain is irregular, so fine lines and small text lose legibility; bold, simple marks read better, and engraving or a single-colour print keeps a natural look. Avoid adding environmental claims to printed inserts unless the supplier evidence for that product supports them; the quotation review confirms what can be stated." },
      ],
      faqs: [
        { question: "What are the cork gifts made of?", answer: "The records list natural cork as the main material, with some items combining cork with cardboard, paper, metal, leather or fabric. Check each product record for its listed materials." },
        { question: "Can we call these gifts sustainable in our communication?", answer: "Describe the materials as recorded. Wider claims such as biodegradable or carbon neutral need specific product evidence, which can be checked for the chosen item during quotation." },
        { question: "Can individual cork items be combined into one gift box?", answer: "Yes. Choose the items and request them packed together, or start from one of the cork gifting combos." },
        { question: "Will a detailed logo show clearly on cork?", answer: "Cork's grain softens fine detail. A bold or single-colour version of the logo usually reads better; the artwork review will advise." },
      ],
    },
  },
  {
    slug: "awards-trophies", singular: "award or trophy", plural: "awards and trophies", intents: ["corporate", "personalized", "bulk"],
    categories: [collection("Trophies and mementos", "/trophy-and-momento/trophy-and-momento", "/assets/categories/trophy.webp"), collection("Corporate gifting", "/corporate-gifting", "/assets/categories/trophy-and-momento.webp")],
    productSource: { subcategories: ["trophy-and-momento"], limit: 8 },
    related: ["pens", "keychains"],
    hub: {
      h1: "Corporate Awards, Trophies and Mementos",
      seoTitle: "Corporate Awards and Trophies with Engraving | Printkee",
      metaDescription: "Plan corporate awards and trophies in metal, crystal glass, wood and acrylic, with guidance on inscriptions, recipient name lists, award categories and event dates.",
      intro: "An award is read out on stage and then displayed for years, so the wording and spelling on it matter as much as the material. This guide covers the trophy and memento range, which includes metal cups and stars, crystal glass, wooden plaques, shields and acrylic awards, and explains how to plan an order for annual functions, sales recognition and long-service events.",
      body: [
        "Metal trophies suit sports days and competitions; crystal glass and acrylic awards suit recognition evenings where the award will stand on a desk; wooden plaques with a metal plate are a traditional format for long service and partner recognition. Size, weight and display setting should be checked on the record for each award you shortlist.",
        "Awards run to a fixed event date, and names are often confirmed late. Settle the design and categories early and treat the final name list as a separate, last step.",
      ],
      blocks: [
        { heading: "How companies structure recognition awards", body: "Annual day functions, sales kick-offs, dealer and distributor meets, long-service ceremonies and sports tournaments each have their own categories, such as top performer, team award, years of service, winner and runner-up. A small number of distinct designs, one per tier, keeps the stage presentation clear." },
        { heading: "Individual inscriptions and a common design", body: "Almost every award carries something specific to the recipient: a name, a category, a year or a team. Keep the shared elements, such as logo, event name and year, in a fixed template, and supply the variable lines in a spreadsheet with one row per award. Approving the spelling of every name is the most important check." },
        { heading: "Planning categories, quantities and the event date", body: "List each award type with its quantity and the inscription for every piece. Note the event date and venue, who will receive the delivery and whether awards should arrive individually boxed for handing over on stage." },
        { heading: "Logo and text on award surfaces", body: "Glass and acrylic usually take engraving or printing within a defined area on the front face; the metal plate on a wooden plaque is engraved or printed; cups and figures offer only a small plate. Long citations may need a smaller font or a separate certificate. The area and method are confirmed for the selected award." },
      ],
      faqs: [
        { question: "Which award material suits a long-service ceremony?", answer: "Wooden plaques with a metal plate and crystal or acrylic awards are common for long service because they display well. Check each record for size and finish." },
        { question: "How should we send recipient names?", answer: "Use a spreadsheet with one row per award, listing name, category and any other inscription. Approve every spelling on the proof before production." },
        { question: "Can different award designs be ordered for different categories?", answer: "Yes. List each design with its quantity and inscriptions so each line can be reviewed." },
        { question: "How much text can an award carry?", answer: "It depends on the engraving or print area of the selected award. Short inscriptions read best; long citations may need a certificate alongside." },
      ],
    },
  },
  {
    slug: "winter-wear", singular: "winter-wear item", plural: "winter wear", intents: ["corporate", "promotional", "personalized", "bulk", "logo"],
    categories: [collection("Corporate winter wear", "/apparel-and-accessories/winter-wear", "/assets/subcategories/winterwear.webp"), collection("Corporate shirts", "/apparel-and-accessories/corporate-shirts", "/assets/subcategories/corporateshirt.webp"), collection("Caps and hats", "/apparel-and-accessories/caps", "/assets/subcategories/cap.webp")],
    productSource: { subcategories: ["winter-wear"], limit: 8 },
    related: ["shirts", "caps"],
    hub: {
      h1: "Branded Winter Wear: Jackets and Hoodies for Teams",
      seoTitle: "Branded Jackets and Hoodies for Corporate Teams | Printkee",
      metaDescription: "Compare branded jackets and hoodies for staff uniforms, outdoor teams and winter gifting, with advice on layer weight, size lists, logo placement, names and repeats.",
      intro: "Winter wear is a functional gift: if it is too light for the climate or the wrong size, it will not be worn. This guide covers the winter wear range in the apparel catalogue, from bomber, softshell, puffer, parka and waterproof jackets to fleece and zip-up hoodies, and explains how to brief a branded winter garment order for staff or events.",
      body: [
        "The catalogue lists jackets with nylon and polyester shells, including insulated, waterproof-membrane and fleece-lined constructions and a 3-in-1 system jacket, and hoodies in polyester fleece, cotton-blend fleece, brushed cotton fleece and thermal-lined fabrics, in sizes S to XXL. A hoodie suits office and casual winter use, a softshell or insulated jacket suits outdoor teams and a waterproof jacket suits rain and site work.",
        "A Delhi NCR winter, a hill-station posting and a cold-storage or night-shift role call for very different layers. Tell us where the garments will be worn.",
      ],
      blocks: [
        { heading: "How companies use branded winter wear", body: "Winter uniforms for security, logistics, retail and hospitality staff; jackets for field and site teams; hoodies for technology teams and offsites; and seasonal employee gifting in the colder months. Uniform use calls for durability and re-orders, while gifting focuses more on look and comfort." },
        { heading: "Names on jackets or a single logo", body: "A chest or sleeve logo is standard. Names or roles on a jacket help identify people in uniformed teams. Each named garment must be matched to a size, so keep the name list and size schedule in one combined sheet." },
        { heading: "Building a size and style schedule", body: "Collect sizes from wearers, record them by style and colour, and keep jackets and hoodies on separate lines. Mention any fit preference and the delivery locations. Winter garments are seasonal, so state the date you need them by as early as possible." },
        { heading: "Logo placement on padded and fleece garments", body: "Puffer and quilted jackets have stitched channels that interrupt print or embroidery, so a chest panel or sleeve is often clearer. Fleece pile can soften fine embroidery, and waterproof fabrics may restrict some decoration methods. Placement and method are confirmed for the selected garment during artwork review." },
      ],
      faqs: [
        { question: "Should we choose jackets or hoodies?", answer: "Hoodies suit indoor, casual and mild-winter use. Jackets suit outdoor work, travel and colder locations; check the record for shell and lining." },
        { question: "Which sizes are available?", answer: "The winter wear records list sizes S to XXL. Confirm availability for each size in your schedule." },
        { question: "Can names be added to uniform jackets?", answer: "Names or roles can be requested where the garment and method allow. Supply each name with its size in one list." },
        { question: "Can we re-order the same jacket next season?", answer: "Mention repeat ordering at enquiry so continuity can be discussed; seasonal availability cannot be promised in advance." },
      ],
    },
  },
  {
    slug: "office-stationery", singular: "office stationery item", plural: "office stationery", intents: ["corporate", "promotional", "bulk", "logo"],
    categories: [collection("Files and folders", "/office-and-writing/file-and-folder", "/assets/categories/officewriting.webp"), collection("Lanyards and ID cards", "/office-and-writing/lanyard-and-id-card", "/assets/categories/office-and-writing.webp"), collection("Notebooks and diaries", "/office-and-writing/notebooks-and-diary-sets", "/assets/categories/officewriting.webp"), collection("Pens and writing sets", "/office-and-writing/pen-and-writing-set", "/assets/categories/office-and-writing.webp")],
    productSource: { subcategories: ["file-and-folder", "lanyard-and-id-card", "notebooks-and-diary-sets", "pen-and-writing-set"], limit: 8 },
    related: ["notebooks-diaries", "pens", "welcome-kits"],
    hub: {
      h1: "Branded Office Stationery: Files, Lanyards and More",
      seoTitle: "Branded Office Stationery, Files and Lanyards | Printkee",
      metaDescription: "Plan branded files and folders, lanyards and ID cards, notebooks and pens for offices and events, with guidance on ID card data, logo areas and multi-item orders.",
      intro: "Office stationery is the branded material people handle at work every day: the folder handed to a candidate, the lanyard worn at reception, the notebook at a meeting. This guide groups the files and folders, lanyard and ID card, notebook and pen ranges and explains how to plan an order that combines several of them.",
      body: [
        "The file and folder range includes A4 document files, expandable accordion folders, PU leather executive folders, clip files, mesh zip document bags and archive storage boxes. Lanyards are listed in polyester, satin, tubular, woven, recycled polyester and dual-layer formats with ID cards. Each serves a different workflow, so start with the process the item supports.",
        "Conference and recruitment teams often need several items per person, such as a folder, notebook, pen and lanyard, and benefit from ordering them together with consistent branding.",
      ],
      blocks: [
        { heading: "How offices use branded stationery", body: "HR uses folders for offer letters and joining documents; admin teams issue lanyards and ID cards to employees and visitors; event teams prepare delegate folders and badges; sales teams carry presentation folders to client meetings; records rooms use archive boxes." },
        { heading: "Variable ID card data and shared branding", body: "A lanyard usually repeats one logo or line of text along the strap, the same for everyone. ID cards are the opposite: each card carries a name, photo, designation or employee number. Supply this as a checked spreadsheet with photos named to match, and agree who approves the data." },
        { heading: "Planning a multi-item stationery order", body: "List each item separately with its quantity, colour and branding, for example A4 files, blue lanyards with cards and spiral notebooks. Say whether items should be packed as one set per delegate or delivered in bulk by item." },
        { heading: "Branding narrow straps and document covers", body: "A lanyard strap is narrow, so the logo or text repeats along its length at a small height; woven lanyards suit simple text, while printed and dual-layer lanyards allow colour. File covers offer a larger area, and PU leather folders suit embossing. Transparent and mesh items limit print options. The method is confirmed for each item." },
      ],
      faqs: [
        { question: "What information do we need for ID cards?", answer: "Usually each person's name, photo and the fields your card design shows, such as designation or employee number. Provide them in a checked spreadsheet with matching photo file names." },
        { question: "Which lanyard type should we choose?", answer: "Woven lanyards suit simple text, while printed and dual-layer styles allow colour artwork. Check the lanyard records for material and attachment." },
        { question: "Can folders, notebooks and pens be packed as delegate sets?", answer: "Yes. Ask for set packing and list the items in each set so packing can be planned at quotation." },
        { question: "Can our logo be embossed on a folder?", answer: "Embossing can be requested on suitable covers such as PU leather folders. Printing suits plastic and board files. The method is confirmed for the selected item." },
      ],
    },
  },
];

const titleCase = (value) => value.replace(/\b\w/g, (letter) => letter.toUpperCase());
const pagePath = (profile, intentKey) => intentKey ? `/${profile.slug}/${intents[intentKey].prefix}-${profile.slug}` : `/${profile.slug}`;
const profileBySlug = Object.fromEntries(profiles.map((profile) => [profile.slug, profile]));

// Hubs link to related hubs and real catalogue collections, not to the canonicalised variants.
const relatedHubLinks = (profile) => profile.related.map((slug) => ({ label: profileBySlug[slug].hub.h1, url: `/${slug}` }));

const variantIntro = (profile, intentKey) => {
  const intent = intents[intentKey];
  const section = profile.hub.blocks[intent.section].heading;
  return `${intent.label} ${profile.plural} are usually chosen for ${intent.lead}. This page keeps the ${profile.plural} guide in one place: read “${section}” below for that part of the brief, then compare the catalogue products. The main reference for this topic is the ${profile.hub.h1} guide.`;
};

const buildPage = (profile, intentKey = "") => {
  const intent = intentKey ? intents[intentKey] : null;
  const { hub } = profile;
  const descriptor = intent ? `${intent.label} ${titleCase(profile.plural)}` : `Custom ${titleCase(profile.plural)}`;
  const keyword = descriptor.toLowerCase();
  const path = pagePath(profile, intentKey);
  const image = profile.categories[0].images[0].url;

  return {
    name: descriptor,
    path,
    slug: path.split("/").filter(Boolean).at(-1),
    pageType: intent ? "CURATED_PRODUCT_INTENT" : "PRODUCT_FAMILY_HUB",
    category: profile.slug,
    subcategory: intentKey || "custom",
    location: "India",
    searchIntent: "commercial",
    primaryKeyword: keyword,
    secondaryKeywords: [`custom ${profile.plural}`, `branded ${profile.plural}`, `${profile.plural} for business`],
    seoTitle: intent ? `${descriptor} for Business Requirements | Printkee` : hub.seoTitle,
    metaDescription: intent ? `${descriptor} for ${intent.lead}. Guidance and catalogue options from the main ${profile.plural} guide.` : hub.metaDescription,
    h1: intent ? `${descriptor} for Business Requirements` : hub.h1,
    intro: intent ? variantIntro(profile, intentKey) : hub.intro,
    bodyContent: hub.body.join("\n\n"),
    contentBlocks: hub.blocks,
    faqs: hub.faqs,
    featuredHeading: `Explore ${profile.plural} collections`,
    featuredProducts: profile.categories,
    productSource: profile.productSource,
    relatedCategories: profile.categories.map(({ name, href }) => ({ label: name, url: href })),
    relatedPages: intent
      ? [{ label: `${hub.h1} (main guide)`, url: pagePath(profile) }, ...relatedHubLinks(profile)]
      : relatedHubLinks(profile),
    relatedLocations: [{ label: "Corporate gifting locations", url: "/locations" }],
    parentPath: intent ? `/${profile.slug}` : profile.categories[0].href,
    ctaText: `Request a ${titleCase(profile.plural)} Quote`,
    quotationPath: "/contact",
    // Intent variants (corporate-/promotional-/bulk-/personalized-/logo-printed-) reuse the
    // hub guide (0 GSC impressions Jun–Sep 2026; see seo-recovery/PROGRAMMATIC-PAGES-DECISION.csv),
    // so they consolidate to the hub via rel=canonical. They stay crawlable (no noindex)
    // and are excluded from XML sitemaps.
    canonicalUrl: `${SITE_URL}${intent ? pagePath(profile) : path}`,
    robots: { index: true, follow: true },
    ogTitle: intent ? `${descriptor} for Business Requirements` : hub.h1,
    ogDescription: intent ? `${descriptor}: guidance and catalogue options from Printkee.` : hub.metaDescription,
    ogImage: image.startsWith("http") ? image : `${SITE_URL}${image}`,
    images: profile.categories.map((item) => item.images[0]),
    schemaOptions: { collectionPage: true, itemList: true, faq: true, breadcrumb: true },
    significantContentUpdatedAt: "2026-11-28T00:00:00.000Z",
  };
};

export const catalogSeoGroups = profiles.map((profile) => ({
  label: titleCase(profile.plural),
  pages: [buildPage(profile), ...profile.intents.map((intentKey) => buildPage(profile, intentKey))],
}));

export const catalogSeoPages = Object.fromEntries(catalogSeoGroups.flatMap((group) => group.pages).map((page) => [page.path, page]));
// Sitemap inventory: only self-canonical pages (the topic hubs).
export const catalogSeoPaths = Object.values(catalogSeoPages)
  .filter((page) => page.canonicalUrl === `${SITE_URL}${page.path}`)
  .map((page) => page.path);
export const getCatalogSeoPage = (path) => catalogSeoPages[path] || null;
