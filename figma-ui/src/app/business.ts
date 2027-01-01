import type { Chat, Data, Message, Profile, Side, Work } from "./store";
import type { Agent } from "./ui";

// Each catalogue entry describes the other side of a simulated, remote enquiry.
type Listing = [
  name: string,
  description: string,
  interest: RegExp,
  minimum?: number,
  pricePaise?: number,
  unit?: "box" | "metre",
];
type Category = { topic: RegExp; Customers: Listing[]; Suppliers: Listing[] };
const catalogue: Category[] = [
  {
    topic: /fabric|textile|dress material/i,
    Customers: [
      [
        "Tailoring studios",
        "Fabric for stitching blouses and dresses",
        /fabric|textile|dress material/i,
      ],
    ],
    Suppliers: [],
  },
  {
    topic: /packag|cake box/i,
    Customers: [
      [
        "Bakery owners’ circle",
        "Boxes and packaging for baked goods",
        /food packag|cake box|bakery packag|packaging box/i,
      ],
    ],
    Suppliers: [],
  },
  {
    topic: /spare part/i,
    Customers: [
      [
        "Repair workshop network",
        "Replacement parts for repair work",
        /spare part|replacement part/i,
      ],
    ],
    Suppliers: [],
  },
  {
    topic: /yarn/i,
    Customers: [["Handloom weavers’ circle", "Yarn for handwoven textiles", /yarn/i]],
    Suppliers: [],
  },
  {
    topic: /tailor|stitch|blouse|uniform|dressmak|sewing|सिलाई|दर्जी/i,
    Customers: [
      [
        "Boutique network",
        "Blouse stitching for boutique clients",
        /blouse|stitch|tailor|सिलाई|दर्जी/i,
      ],
      ["School uniform buyers", "Uniform tailoring for school groups", /uniform|tailor|सिलाई/i],
    ],
    Suppliers: [
      [
        "Textile collective",
        "Cotton and dress fabric by the metre",
        /fabric|cloth|cotton|textile|कपड़ा/i,
        5,
        8500,
        "metre",
      ],
      ["Sewing supplies desk", "Thread, buttons and zips", /thread|button|zip/i],
    ],
  },
  {
    topic: /grocery|groceries|kirana|किराना/i,
    Customers: [
      [
        "Household buying group",
        "Recurring orders for household groceries",
        /grocer|kirana|food|rice|किराना/i,
      ],
    ],
    Suppliers: [
      [
        "Wholesale grocery hub",
        "Grocery stock and household staples",
        /stock|grocer|rice|staples|food/i,
      ],
    ],
  },
  {
    topic: /\bai\b|chatbot|automation|ai.agent|एआई/i,
    Customers: [
      [
        "Small business owners’ circle",
        "A demo of AI agents for customer enquiries",
        /ai|bot|agent|automation|एआई/i,
      ],
      [
        "Independent retail network",
        "Help automating shop follow-ups and replies",
        /ai|bot|agent|automation|एआई/i,
      ],
    ],
    Suppliers: [
      [
        "Integration studio",
        "API integrations and technical partnerships",
        /integrat|api|partner|developer|software/i,
      ],
      ["Cloud services desk", "Hosting and model API access", /host|cloud|compute|api|model/i],
    ],
  },
  {
    topic: /saree|sari\b|साड़ी|साडी/i,
    Customers: [
      ["Ethnic wear buyers", "Sarees for independent boutiques", /saree|sari|साड़ी|साडी/i],
    ],
    Suppliers: [
      ["Weavers’ circle", "Handwoven sarees for resellers", /saree|sari|supply|stock|weav|साड़ी/i],
    ],
  },
  {
    topic: /repair|spare part|mechanic|मरम्मत/i,
    Customers: [
      ["Repair enquiry group", "Repair appointments arranged online", /repair|mechanic|मरम्मत/i],
    ],
    Suppliers: [
      ["Spare parts exchange", "Replacement parts for repair shops", /parts|spares|component/i],
    ],
  },
  {
    topic: /tuit?ion|tutor|teach|classes|coaching|ट्यूशन/i,
    Customers: [
      [
        "Parents’ learning circle",
        "Online tuition for school students",
        /tuit?ion|tutor|math|english|teach|class|coaching|ट्यूशन/i,
      ],
    ],
    Suppliers: [
      [
        "Learning materials desk",
        "Teaching resources and worksheets",
        /resource|material|worksheet|book/i,
      ],
    ],
  },
  {
    topic: /marketplace|two.sided platform/i,
    Customers: [
      ["Online buyers’ group", "A marketplace with more sellers", /market|platform|store/i],
    ],
    Suppliers: [
      [
        "Independent seller network",
        "Sellers looking for marketplace listings",
        /vendor|seller|listing|merchant/i,
      ],
    ],
  },
  {
    topic: /bake|baking|bread|cake|pastry|pastries|cookies|बेकरी/i,
    Customers: [
      [
        "Canteen buyers’ circle",
        "Fresh baked goods for canteen menus",
        /bak|bread|pastr|cake|cooki|बेकरी/i,
      ],
      ["Celebration planners", "Cakes for special occasions", /cake|bakery/i],
    ],
    Suppliers: [
      [
        "Bakery packaging desk",
        "Food-safe packaging and cake boxes",
        /pack|box|carton/i,
        20,
        1200,
        "box",
      ],
      [
        "Baking supplies hub",
        "Flour, sugar and baking ingredients",
        /ingredient|flour|sugar|suppl|material/i,
      ],
    ],
  },
  {
    topic: /weaver|weaving|handloom|woven|बुनकर/i,
    Customers: [
      [
        "Handloom boutique network",
        "Handwoven textiles and home linens",
        /weav|hand|woven|cloth|textile|बुनकर/i,
      ],
    ],
    Suppliers: [["Yarn collective", "Cotton and silk yarn", /yarn|cotton|silk|thread/i]],
  },
  {
    topic: /pickle|अचार/i,
    Customers: [["Speciality food retailers", "Pickles for food shops", /pickle|अचार/i]],
    Suppliers: [
      ["Jar owners’ collective", "Glass jars for food storage", /jar|pack|glass|bottle/i],
    ],
  },
  {
    topic: /\b(glass )?jars?\b/i,
    Customers: [["Pickle makers’ group", "Jars for packing pickles", /jar/i]],
    Suppliers: [],
  },
  {
    topic: /design|illustrat|video|content creat|photograph/i,
    Customers: [
      [
        "Local brand network",
        "Creative services for product launches",
        /design|illustrat|video|content|photo/i,
      ],
    ],
    Suppliers: [],
  },
];
export interface Match {
  name: string;
  description: string;
  why: string;
  side: Side;
  agent: Agent;
  price?: string;
  pricePaise?: number;
  unit?: string;
  minimum?: number;
  score: number;
}
export const empty = "No matching profiles in the simulated catalogue yet.";
export function missingDetails(profile: Profile, side: Side) {
  const f = profile.fields;
  if (/(local|nearby|in.person|offline) only|no remote/i.test(f.search || f.location || ""))
    return "Only remote enquiries are available here. Update your search area if remote suppliers or customers would work.";
  if (side === "Customers")
    return f.offer
      ? "Describe the exact service or product and who normally buys it."
      : "Tell Echo what you offer and who it’s for.";
  if (!f.need || /customer|buyers?|clients?|^suppliers?$/i.test(f.need))
    return "What do you need to source? Name the material, product or service a supplier should provide.";
  if (f.ceiling || f.quantity)
    return "Check the quantity, unit and private budget against the supplier’s minimum. Your limits stay private.";
  return "Include a specific material or service and your search area. The demo catalogue only has remote enquiries.";
}
export function matches(data: Pick<Data, "profile" | "dismissed">, side: Side) {
  const { fields: f, roles } = data.profile!,
    isBuyer = side === "Customers",
    query = isBuyer ? f.offer : f.need;
  const list: Match[] = [];
  if (!query) return list;
  const area = f.search || f.location || "";
  if (/(local|nearby|in.person|offline) only|no remote/i.test(area)) return list;
  const context = [f.offer, f.story, f.otherRole, ...roles].join(" ");
  const qty = f.quantity?.match(/^\d+\b/)?.[0];
  for (const c of catalogue) {
    if (!c.topic.test(context) && !c.topic.test(query)) continue;
    for (const [name, description, interest, minimum, price, unit] of c[side]) {
      const generalSupply =
        !isBuyer &&
        /^(find |need )?(better |more )?(new )?(stock|supply|suppliers?|materials?|inputs?)$/i.test(
          query,
        );
      if (data.dismissed.includes(name) || (!interest.test(query) && !generalSupply)) continue;
      const compatibleUnit =
        !unit ||
        !f.unit ||
        (unit === "box" ? /^(box|boxes|units?|pieces?)$/i : /^(metres?|meters?|m)$/i).test(f.unit);
      if (!compatibleUnit || (minimum && qty && Number(qty) < minimum)) continue;
      if (price && f.ceiling && BigInt(price) > paise(f.ceiling)) continue;
      const reasons = [
        generalSupply
          ? "Related to your trade"
          : isBuyer
            ? "Needs what you offer"
            : "Offers what you need",
        "Remote enquiry",
        `${f.language} accepted`,
      ];
      if (qty && minimum) reasons.push("Meets minimum quantity");
      if (price && f.ceiling) reasons.push("Within your private limit");
      list.push({
        name,
        description,
        why: reasons.join(" · "),
        side,
        agent: isBuyer ? "Echo" : "Moss",
        minimum,
        unit,
        pricePaise: price,
        price: price ? rupees(BigInt(price)) : undefined,
        score: reasons.length + (interest.test(query) ? 3 : 0) + (price ? 1 : 0),
      });
    }
  }
  return list.sort((a, b) => b.score - a.score);
}
const paise = (n: string) => {
  const [a, b = ""] = n.replaceAll(",", "").split(".");
  return BigInt(a) * 100n + BigInt(b.padEnd(2, "0"));
};
function rupees(value: bigint) {
  const n = value < 0n ? -value : value;
  return `${value < 0n ? "−" : ""}₹${(n / 100n).toLocaleString("en-IN")}.${String(n % 100n).padStart(2, "0")}`;
}
function gcd(a: bigint, b: bigint): bigint {
  return b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b);
}
function formatRate(numerator: bigint, denominator: bigint) {
  if (denominator === 0n) return "undefined at zero sales";
  const divisor = gcd(numerator, denominator);
  const magnitude = numerator < 0n ? -numerator : numerator;
  const scaled = (magnitude * 100n + denominator / 2n) / denominator;
  const rounded = `${numerator < 0n ? "−" : ""}${scaled / 100n}.${String(scaled % 100n).padStart(2, "0")}%`;
  return (numerator * 100n) % denominator === 0n
    ? rounded
    : `${numerator / divisor}/${denominator / divisor}% (about ${rounded})`;
}
export function quotation(quantity: string, price: string, fees: string) {
  if (
    !/^[1-9]\d{0,8}$/.test(quantity) ||
    ![price, fees].every((s) => /^\d{1,10}(\.\d{1,2})?$/.test(s))
  )
    return;
  const unit = paise(price),
    additional = paise(fees),
    subtotal = BigInt(quantity) * unit;
  if (!unit) return;
  const amount = rupees(subtotal + additional);
  return {
    amount,
    breakdown: `${quantity} × ${rupees(unit)} = ${rupees(subtotal)}\nFees and taxes: ${rupees(additional)}\nTotal: ${rupees(subtotal)} + ${rupees(additional)} = ${amount}`,
  };
}
export function money(text: string, f: Profile["fields"]) {
  const t = text
    .toLowerCase()
    .replace(/(?<=\d),(?=\d)/g, "")
    .replaceAll("₹", "")
    .replace(/\brs\.?|\binr/g, "")
    .replace(/\s+/g, " ");
  if (/\d+\.\d{3}|-\s*\d|\d\s*(?:lakh|crore|thousand|k\b)/.test(t))
    return "Please give full, positive rupee amounts with up to two decimal places.";
  const read = (key: string) =>
    t.match(
      new RegExp(
        `(?:${key})(?: price| per unit)?(?: is| of| at| for)?[ :=]*(\\d+(?:\\.\\d{1,2})?)`,
      ),
    )?.[1];
  const figures = t.match(/\d+(?:\.\d+)?/g) || [];
  const clarify =
    "What are the cost and selling price per unit? Use “cost …, sell …, quantity …, shipping …” in ₹. For a total, enter quantity × price. To compare two prices, use “compare … vs …”.";
  if (/\d\s*%|(?:^|[^\d])\.\d/.test(t)) return clarify;
  const multi = t.match(/(\d+(?:\.\d+)?)\s*(?:x|×|\*|units at|pieces at)\s*(\d+(?:\.\d+)?)/);
  if (multi && figures.length === 2) {
    const product = paise(multi[1]) * paise(multi[2]);
    if (product % 100n)
      return "The product includes a fraction of a paise. Please specify how it should be rounded.";
    return `${multi[1]} × ${rupees(paise(multi[2]))} = ${rupees(product / 100n)}`;
  }
  if (/compare| vs | versus /.test(t) && figures.length === 2) {
    let [a, b] = figures.map(paise);
    if (a < b) [a, b] = [b, a];
    return `Price difference: ${rupees(a)} − ${rupees(b)} = ${rupees(a - b)}. This is not a recorded saving.`;
  }
  const batch = t.match(
    /(?:buy|bought|purchased?)\s+(\d+)\s+(?:units|items|pieces)\s+(?:at|@)\s*(\d+(?:\.\d+)?)/,
  );
  const cost = batch?.[2] || read("costs?|buy(?:ing)?|purchase|supplier price"),
    sale = read("sell(?:ing)?|sale|sold");
  const charge =
    read("shipping|delivery|packing|fees?|tax") ||
    t.match(/(\d+(?:\.\d+)?)\s*(?:shipping|delivery|packing|fees?|tax)/)?.[1];
  const count = read("qty|quantity") || t.match(/(\d+(?:\.\d+)?) (?:units|items|pieces)/)?.[1],
    qty = count || "1";
  // Don't silently discard an unrecognised charge or use quantity as price.
  const used = [cost, sale, charge, count].filter(Boolean).sort();
  if (
    !cost ||
    !sale ||
    qty.includes(".") ||
    !BigInt(qty) ||
    figures.sort().join("|") !== used.join("|") ||
    (!charge && /shipping|delivery|packing|fees?|tax/.test(t))
  )
    return clarify;
  const q = BigInt(qty),
    total = paise(cost) * q + paise(charge || "0"),
    sales = paise(sale) * q,
    profit = sales - total;
  const pct = formatRate(profit * 100n, sales);
  return `Cost: ${q} × ${rupees(paise(cost))}${charge ? ` + ${rupees(paise(charge))}` : ""} = ${rupees(total)}\nSales: ${q} × ${rupees(paise(sale))} = ${rupees(sales)}\nProfit: ${rupees(sales)} − ${rupees(total)} = ${rupees(profit)}\nMargin: profit ÷ sales × 100 = ${pct}${f.margin && sales && profit * 10000n < sales * paise(f.margin) ? "\nBelow your private target. Do not commit." : ""}`;
}
export function unsafe(text: string, profile: Profile, external = false) {
  if (/hidden|undisclosed|extra (?:charges?|fees?)|unconfirmed fee|surprise fee/i.test(text))
    return "A charge is missing from the agreed total. Ask for a full written breakdown of fees before continuing.";
  if (
    /pay (?:first|now|upfront)|advance payment|upfront|otp\b|password|upi pin|suspicious|non.refundable|auto.?renew|bank details|guaranteed|wire transfer|https?:\/\//i.test(
      text,
    )
  )
    return "A fee, payment term or request for sensitive information needs checking. Confirm the full cost and identity first.";
  if (
    /\b(place (?:an? |the )?order|buy now|i commit|confirm (?:the )?order|send money|i agree to pay|accept the deal)\b/i.test(
      text,
    )
  )
    return "This would create a commitment. No orders or payments can be made here.";
  const { ceiling, margin } = profile.fields;
  if (
    external &&
    (/private|ceiling|max(?:imum)? (price|budget)|my limit|margin/i.test(text) ||
      [ceiling, margin].some(
        (n) =>
          n &&
          text
            .replaceAll(",", "")
            .match(/\d+(?:\.\d{1,2})?/g)
            ?.some((value) => paise(value) === paise(n)),
      ))
  )
    return "This may disclose a private limit. Remove it before sharing.";
  if (ceiling) {
    const prices = [
      ...text
        .replace(
          /(?:sell(?:ing)?|sold|sales?)\s*(?:price|at|for|is)?\s*(?:₹|rs\.?)?\s*[\d.,]+/gi,
          "",
        )
        .replaceAll(",", "")
        .matchAll(
          /(?:₹|rs\.?|price|pay|at|cost|quote|offer|buy)\s*(?:of|is|for)?\s*(\d+(?:\.\d{1,2})?)/gi,
        ),
    ];
    if (prices.some((m) => paise(m[1]) > paise(ceiling)))
      return "The quoted amount is above your private price ceiling. Ask for a revised quote.";
  }
  return "";
}
export function work(
  type: Work["type"],
  agent: Agent,
  party: string,
  note: string,
  simulated = false,
): Work {
  return {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    type,
    agent,
    party,
    note,
    simulated,
    status: "Waiting",
  };
}
export function draft(
  profile: Profile,
  side: Side,
  party: string,
  follow = false,
  simulated = false,
) {
  const f = profile.fields,
    customer = side === "Customers",
    topic = customer ? f.offer : f.need;
  // Free-form owner input can contain limits. Never copy a story or commercial terms to an outgoing draft.
  const safe =
    topic && !unsafe(topic, profile, true) && !/\d|₹|%|budget|price|cost|profit|rupee/i.test(topic)
      ? topic.slice(0, 110)
      : "";
  const start = follow ? "Hello! I wanted to follow up." : "Hello!";
  const body = customer
    ? `I’d love to discuss ${safe || "how my business can help you"}. ${/\bai\b|automati|bot/i.test(topic) ? "Would you be open to a short demo for your business?" : "Could we talk about what you need and when?"}`
    : `Could you share availability for ${safe && !/\b(i|we|need|want|looking|customers?|buyers?)\b/i.test(safe) ? safe : "your supplies"}? Please include minimum quantities, delivery times and the full price including fees.`;
  const listing = simulated
    ? matches({ profile, dismissed: [] }, side).find((m) => m.name === party)
    : undefined;
  const price = listing?.pricePaise;
  const qty = f.quantity && /^[1-9]\d*$/.test(f.quantity) ? f.quantity : undefined;
  const estimate = price
    ? {
        amount: qty ? rupees(BigInt(qty) * BigInt(price)) : undefined,
        breakdown: qty
          ? `Sample subtotal: ${qty} × ${rupees(BigInt(price))} = ${rupees(BigInt(qty) * BigInt(price))}\nFees and delivery not confirmed.`
          : `Sample rate: ${rupees(BigInt(price))} per ${listing?.unit || "unit"}. Quantity not confirmed.`,
      }
    : {};
  return {
    ...estimate,
    ...work(follow ? "Follow-up" : "Draft", "Pico", party, `${start} ${body}`, simulated),
    side,
  };
}
export interface Result {
  unclear?: boolean;
  messages: Message[];
  work?: Work;
  side?: Side;
}
export function respond(data: Data, text: string, agent: Agent, chat?: Chat): Result {
  const profile = data.profile!,
    f = profile.fields,
    about = f.offer || "your business";
  const say = (who: Agent, body: string, extra: Partial<Message> = {}): Result => ({
    messages: [{ agent: who, text: body, ...extra }],
  });
  const reason = unsafe(text, profile);
  if (reason) {
    const item = work("Task", "Aster", "Deal check", text);
    return {
      ...say("Aster", `Blocked. ${reason}`, { action: "blocked" }),
      work: { ...item, status: "Blocked", reason },
    };
  }
  const supply = /suppl(?!y\b)|source|vendor|\bbuy\b|raw material|stock|खरीद|आपूर्तिकर्ता/i.test(text);
  const customer = /customer|client|buyer|sell more|leads?\b|opportunit|partner|ग्राहक|खरीदार/i.test(
    text,
  );
  const side: Side = supply ? "Suppliers" : "Customers";
  const missing = (what: string) =>
    say("Kito", `I do not know this yet. Tell me and I will remember it. ${what}`, {
      action: "memory",
    });
  if (/digest|today.s work|reminder/i.test(text)) {
    const approved = data.work.filter(
      (w) =>
        w.status === "Approved" && new Date(w.date).toDateString() === new Date().toDateString(),
    ).length;
    const count = data.work.filter((w) => w.status === "Waiting").length;
    return say(
      "Kito",
      `Today: ${approved} approved. ${count ? `${count} decisions still need your yes.` : "Nothing needs your yes right now."} ${data.searched.length ? "Searches: " + data.searched.join(", ") + "." : "No searches yet."}`,
      { action: count ? "review" : "record" },
    );
  }
  const write = /draft|message|follow.up|reply|quot(?:ation|e)|email|outreach|introduct|संदेश/i.test(
    text,
  );
  if (!write && /safety|risk|safe|check.*deal/i.test(text)) agent = "Aster";
  if (!write && /pool|group (order|buy)/i.test(text)) agent = "Moss";
  if (
    !write &&
    (/\b(margins?|profit|math|costs?|total|prices?|saving|compare|budget|sell|sale)\b|₹|\d\s*[x×*]|लाभ|कीमत/i.test(
      text,
    ) ||
      (agent === "Tally" && !customer && !supply))
  ) {
    const maths = money(text, f);
    if (maths.includes("Below your private target")) {
      const reason = "The margin falls below your private target.";
      return {
        messages: [
          { agent: "Tally", text: maths },
          { agent: "Aster", text: `Blocked. ${reason}`, action: "blocked" },
        ],
        work: { ...work("Task", "Aster", "Margin check", maths), status: "Blocked", reason },
      };
    }
    return say("Tally", maths);
  }
  if (write || (agent === "Pico" && !customer && !supply)) {
    const previous = chat?.messages
      .slice()
      .reverse()
      .find((m) => m.side);
    const target = supply || customer ? side : previous?.side || side;
    if (target === "Customers" && !f.offer) return missing("What can you supply?");
    if (target === "Suppliers" && !f.need) return missing("What supplies do you need?");
    if (/quote|quotation/i.test(text) && target === "Customers")
      return say(
        "Pico",
        `For a quotation about ${about}, what quantity, unit price and fees should I use? Tally will check the total.`,
        { action: "quote" },
      );
    const match = matches(data, target).find(
      (m) =>
        text.toLowerCase().includes(m.name.toLowerCase()) ||
        (previous?.side === target && previous.text.includes(m.name)),
    );
    const item = draft(
      profile,
      target,
      match?.name || (target === "Suppliers" ? "Potential supplier" : "Potential customer"),
      /follow.up/i.test(text),
      !!match,
    );
    return {
      work: item,
      messages: [
        { agent: "Pico", text: "Draft only", draft: item.note },
        {
          agent: "Kito",
          text: "Please review this wording. Nothing has been sent.",
          action: "review",
        },
      ],
    };
  }
  if (/pool|group (order|buy)/i.test(text))
    return say(
      "Moss",
      `I checked for a pool for your business. There are no confirmed participants. I’d need compatible quantities, location and dates before combining requests.`,
    );
  if (supply && customer && f.offer && f.need) {
    return {
      messages: [
        {
          agent: "Echo",
          text: `I checked both sides: ${matches(data, "Customers").length} simulated customer matches for ${f.offer}.`,
        },
        {
          agent: "Moss",
          text: `I found ${matches(data, "Suppliers").length} simulated supplier matches.`,
          action: "both",
        },
      ],
    };
  }
  if (customer || supply || agent === "Echo" || agent === "Moss") {
    const s = supply || (!customer && agent === "Moss") ? "Suppliers" : "Customers";
    if (s === "Customers" && !f.offer) return missing("What do you offer?");
    if (s === "Suppliers" && !f.need) return missing("What do you need?");
    const list = matches(data, s),
      body = s === "Customers" ? `customers for ${f.offer}` : `suppliers that fit your request`;
    const messages: Message[] = [
      {
        agent: "Echo",
        text: `I looked for ${body}. ${list.length ? `I found ${list.length} simulated ${list.length === 1 ? "match" : "matches"}, including ${list[0].name}. ${list[0].description}.` : empty + " " + missingDetails(profile, s)}`,
        side: s,
      },
    ];
    if (s === "Suppliers" && list.length)
      messages.push({
        agent: "Moss",
        text: `${list[0].name}: ${list[0].why}. Confirm delivery before making a decision.`,
      });
    return { messages, side: s };
  }
  if (agent === "Aster" || /safety|risk|safe|check.*deal/i.test(text))
    return say(
      "Aster",
      `For ${about}, check the full cost, cancellation rights and payment timing. Share the exact terms without personal details so I can flag risks. I can’t verify the other party.`,
    );
  if (/memory|remember|my business|my name|my location/i.test(text))
    return say(
      "Kito",
      `I have your business details for ${about}. Correct or add facts in your business memory.`,
      { action: "memory" },
    );
  if (/approv|send|order|spend/i.test(text))
    return say(
      "Kito",
      "I can prepare a draft for review, not send or spend. Decisions stay in Approvals until you choose.",
      { action: "review" },
    );
  return {
    unclear: true,
    ...say(
      "Kito",
      `For ${about}, should Echo look for ${f.customers || "customers"}, Moss check supplier options, or Pico draft a ${/\bai\b/i.test(about) ? "demo invitation" : "follow-up"}? You can also give Tally a cost and selling price.`,
    ),
  };
}

export function decideWork(item: Work, status: "Approved" | "Rejected", profile: Profile): Work {
  if (item.status !== "Waiting") return item;
  const reason = unsafe(item.note, profile, true);
  if (status === "Approved" && reason) return { ...item, status: "Blocked", reason };
  return { ...item, status, date: new Date().toISOString() };
}
export const ledger = (work: Work[]) => work.filter((w) => w.status === "Approved");
