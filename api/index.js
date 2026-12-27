// server/apiApp.ts
import express from "express";
import crypto from "crypto";
import { z } from "zod";

// src/data/seedData.ts
var DEFAULT_SETTINGS = {
  brandName: "Ruchira",
  brandInitials: "R",
  heroTitle: "Bold flavor, crafted fresh for India.",
  heroSubtitle: "Chargrilled protein bowls, crispy smash burgers, wholesome plates, snacks, and craft drinks \u2014 customized to your taste and delivered hot.",
  language: "en",
  currencyCode: "INR",
  currencySymbol: "\u20B9",
  taxRate: 5,
  // Standard Indian restaurant GST %
  deliveryFee: 40,
  freeDeliveryThreshold: 499,
  serviceArea: "[Owner: Set delivery city, areas & PIN codes \u2014 India]",
  contactEmail: "[Owner Email Placeholder]",
  contactPhone: "+91 [Owner Phone Placeholder]",
  contactAddress: "[Ruchira Kitchen Address Placeholder, City, PIN Code]",
  openingHours: "Daily \xB7 10:00 AM \u2013 11:00 PM IST (Placeholder)",
  deliveryEnabled: true,
  pickupEnabled: true,
  showOffersSection: true,
  showPopularSection: true,
  updatedAt: "2026-12-23T00:00:00.000Z"
};
var DEMO_MENU_ITEMS = [
  {
    id: "item-herb-chicken-bowl",
    categoryId: "cat-protein-bowls",
    name: "Chargrilled Herb Chicken Bowl",
    nameBn: "\u099A\u09BE\u09B0\u0997\u09CD\u09B0\u09BF\u09B2\u09CD\u09A1 \u09B9\u09BE\u09B0\u09CD\u09AC \u099A\u09BF\u0995\u09C7\u09A8 \u09AC\u09CB\u09B2",
    description: "Lemon-oregano grilled chicken breast over turmeric quinoa with roasted sweet potato, sliced avocado, pickled red onion, edamame, and sesame tahini.",
    basePrice: 299,
    prepTimeMinutes: 16,
    available: true,
    featured: true,
    popular: true,
    archived: false,
    imageUrl: "/src/assets/images/dish_protein_bowl_1798013795840.jpg",
    visualTone: "herb",
    ingredients: ["Chicken breast", "Turmeric quinoa", "Sweet potato", "Avocado", "Edamame", "Pickled red onion", "Tahini dressing", "Black sesame"],
    allergens: ["Sesame", "Soy"],
    nutrition: { calories: 620, protein: 48, carbs: 52, fat: 22 },
    isDemo: true,
    sortOrder: 1,
    updatedAt: "2026-12-23T00:00:00.000Z",
    customizationGroups: [
      {
        id: "grp-size",
        title: "Portion Size",
        titleBn: "\u09AA\u09CB\u09B0\u09B6\u09A8 \u09B8\u09BE\u0987\u099C",
        type: "single",
        required: true,
        options: [
          { id: "opt-reg", label: "Regular Bowl", priceDelta: 0, available: true, caloriesDelta: 0 },
          { id: "opt-lg", label: "Large (+50% protein)", priceDelta: 99, available: true, caloriesDelta: 220 },
          { id: "opt-light", label: "Light Base (half grain)", priceDelta: 0, available: true, caloriesDelta: -110 }
        ]
      },
      {
        id: "grp-spice",
        title: "Spice Level",
        titleBn: "\u099D\u09BE\u09B2\u09C7\u09B0 \u09AE\u09BE\u09A4\u09CD\u09B0\u09BE",
        type: "single",
        required: true,
        options: [
          { id: "sp-mild", label: "Mild Herb", priceDelta: 0, available: true },
          { id: "sp-med", label: "Medium Pepper", priceDelta: 0, available: true },
          { id: "sp-hot", label: "Chili Crisp Hot", priceDelta: 20, available: true }
        ]
      },
      {
        id: "grp-sauce",
        title: "House Sauce",
        titleBn: "\u09B8\u09B8 \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8",
        type: "single",
        required: true,
        options: [
          { id: "sc-tahini", label: "Lemon Sesame Tahini", priceDelta: 0, available: true, allergens: ["Sesame"] },
          { id: "sc-yogurt", label: "Garlic Herb Yogurt", priceDelta: 0, available: true, allergens: ["Dairy"] },
          { id: "sc-harissa", label: "Smoky Harissa Lime", priceDelta: 25, available: true }
        ]
      },
      {
        id: "grp-addons",
        title: "Add-Ons",
        titleBn: "\u0985\u09A4\u09BF\u09B0\u09BF\u0995\u09CD\u09A4 \u099F\u09AA\u09BF\u0982",
        type: "multi",
        required: false,
        maxSelect: 3,
        options: [
          { id: "ad-egg", label: "Soft-boiled egg", priceDelta: 35, available: true, allergens: ["Egg"] },
          { id: "ad-avocado", label: "Extra avocado", priceDelta: 65, available: true },
          { id: "ad-feta", label: "Crumbled feta", priceDelta: 45, available: true, allergens: ["Dairy"] },
          { id: "ad-truffle", label: "Truffle hummus scoop", priceDelta: 75, available: false, allergens: ["Sesame"] }
        ]
      },
      {
        id: "grp-remove",
        title: "Remove Ingredients",
        titleBn: "\u0989\u09AA\u09BE\u09A6\u09BE\u09A8 \u09AC\u09BE\u09A6 \u09A6\u09BF\u09A8",
        type: "remove",
        required: false,
        options: [
          { id: "rm-onion", label: "No pickled onion", priceDelta: 0, available: true },
          { id: "rm-sesame", label: "No sesame seeds", priceDelta: 0, available: true },
          { id: "rm-edamame", label: "No edamame", priceDelta: 0, available: true }
        ]
      }
    ]
  },
  {
    id: "item-double-smash",
    categoryId: "cat-fast-food",
    name: "Double Ember Smash Burger",
    nameBn: "\u09A1\u09BE\u09AC\u09B2 \u098F\u09AE\u09CD\u09AC\u09BE\u09B0 \u09B8\u09CD\u09AE\u09CD\u09AF\u09BE\u09B6 \u09AC\u09BE\u09B0\u09CD\u0997\u09BE\u09B0",
    description: "Two crispy-edge seared patties layered with aged cheddar, caramelized sweet onions, dill crinkle pickles, and smoky herb sauce in toasted brioche.",
    basePrice: 279,
    prepTimeMinutes: 14,
    available: true,
    featured: true,
    popular: true,
    archived: false,
    imageUrl: "/src/assets/images/dish_smash_burger_1798013795285.jpg",
    visualTone: "ember",
    ingredients: ["Seared patties", "Brioche bun", "Aged cheddar", "Caramelized onions", "Dill pickles", "Iceberg lettuce", "Smoky herb sauce"],
    allergens: ["Gluten", "Dairy", "Egg", "Sesame"],
    nutrition: { calories: 740, protein: 42, carbs: 44, fat: 43 },
    isDemo: true,
    sortOrder: 2,
    updatedAt: "2026-12-23T00:00:00.000Z",
    customizationGroups: [
      {
        id: "grp-patty",
        title: "Patty Build",
        type: "single",
        required: true,
        options: [
          { id: "pt-single", label: "Single Patty", priceDelta: -50, available: true, caloriesDelta: -180 },
          { id: "pt-double", label: "Double Patty (Signature)", priceDelta: 0, available: true },
          { id: "pt-triple", label: "Triple Stack", priceDelta: 89, available: true, caloriesDelta: 240 }
        ]
      },
      {
        id: "grp-side",
        title: "Pair With a Side",
        type: "single",
        required: false,
        options: [
          { id: "sd-none", label: "Burger only", priceDelta: 0, available: true },
          { id: "sd-sweet", label: "Spiced sweet potato fries", priceDelta: 99, available: true },
          { id: "sd-salad", label: "Crisp cucumber herb slaw", priceDelta: 79, available: true }
        ]
      },
      {
        id: "grp-addons",
        title: "Extras",
        type: "multi",
        required: false,
        options: [
          { id: "ex-jalapeno", label: "Charred jalape\xF1os", priceDelta: 25, available: true },
          { id: "ex-cheddar", label: "Extra aged cheddar", priceDelta: 35, available: true, allergens: ["Dairy"] },
          { id: "ex-gf-bun", label: "Gluten-free bun swap", priceDelta: 55, available: false }
        ]
      },
      {
        id: "grp-remove",
        title: "Remove Ingredients",
        type: "remove",
        required: false,
        options: [
          { id: "rm-pickles", label: "No pickles", priceDelta: 0, available: true },
          { id: "rm-onions", label: "No caramelized onions", priceDelta: 0, available: true },
          { id: "rm-sauce", label: "Sauce on side", priceDelta: 0, available: true }
        ]
      }
    ]
  },
  {
    id: "item-miso-salmon-bowl",
    categoryId: "cat-healthy-meals",
    name: "Miso-Glazed Salmon & Black Rice",
    nameBn: "\u09AE\u09BF\u09B8\u09CB \u09B8\u09CD\u09AF\u09BE\u09AE\u09A8 \u0993 \u09AC\u09CD\u09B2\u09CD\u09AF\u09BE\u0995 \u09B0\u09BE\u0987\u09B8",
    description: "Caramelized salmon fillet over forbidden black rice with charred broccolini, cucumber ribbons, jammy egg, scallions, and toasted white sesame.",
    basePrice: 399,
    prepTimeMinutes: 19,
    available: true,
    featured: true,
    popular: true,
    archived: false,
    imageUrl: "/src/assets/images/dish_salmon_bowl_1798013796796.jpg",
    visualTone: "oat",
    ingredients: ["Salmon fillet", "White miso glaze", "Black rice", "Broccolini", "Cucumber", "Soft-boiled egg", "Scallions", "Sesame seeds"],
    allergens: ["Fish", "Soy", "Egg", "Sesame"],
    nutrition: { calories: 590, protein: 39, carbs: 49, fat: 26 },
    isDemo: true,
    sortOrder: 3,
    updatedAt: "2026-12-23T00:00:00.000Z",
    customizationGroups: [
      {
        id: "grp-base",
        title: "Base Choice",
        type: "single",
        required: true,
        options: [
          { id: "bs-black-rice", label: "Forbidden Black Rice", priceDelta: 0, available: true },
          { id: "bs-quinoa", label: "Turmeric Quinoa", priceDelta: 30, available: true },
          { id: "bs-greens", label: "Baby Greens & Edamame", priceDelta: 0, available: true }
        ]
      },
      {
        id: "grp-addons",
        title: "Add-Ons",
        type: "multi",
        required: false,
        options: [
          { id: "ad-avo", label: "Sliced avocado", priceDelta: 65, available: true },
          { id: "ad-ginger", label: "Extra pickled ginger", priceDelta: 20, available: true },
          { id: "ad-broc", label: "Double charred broccolini", priceDelta: 55, available: true }
        ]
      }
    ]
  },
  {
    id: "item-crispy-honey-chicken",
    categoryId: "cat-fast-food",
    name: "Spicy Honey Crispy Chicken",
    nameBn: "\u09B8\u09CD\u09AA\u09BE\u0987\u09B8\u09BF \u09B9\u09BE\u09A8\u09BF \u0995\u09CD\u09B0\u09BF\u09B8\u09CD\u09AA\u09BF \u099A\u09BF\u0995\u09C7\u09A8",
    description: "Buttermilk-brined chicken thigh fried crisp and glazed with chili honey, topped with purple cabbage herb slaw and thick dill pickles on potato brioche.",
    basePrice: 249,
    prepTimeMinutes: 15,
    available: true,
    featured: false,
    popular: true,
    archived: false,
    imageUrl: "/src/assets/images/dish_crispy_chicken_1798013796938.jpg",
    visualTone: "citrus",
    ingredients: ["Chicken thigh", "Buttermilk batter", "Potato brioche", "Chili honey", "Purple cabbage slaw", "Dill pickles"],
    allergens: ["Gluten", "Dairy", "Egg"],
    nutrition: { calories: 680, protein: 35, carbs: 58, fat: 34 },
    isDemo: true,
    sortOrder: 4,
    updatedAt: "2026-12-23T00:00:00.000Z",
    customizationGroups: [
      {
        id: "grp-heat",
        title: "Glaze Heat",
        type: "single",
        required: true,
        options: [
          { id: "hz-sweet", label: "Classic Honey", priceDelta: 0, available: true },
          { id: "hz-hot", label: "Chili Honey (Medium)", priceDelta: 0, available: true },
          { id: "hz-fire", label: "Ghost Pepper Honey", priceDelta: 25, available: true }
        ]
      },
      {
        id: "grp-side",
        title: "Side Pairing",
        type: "single",
        required: false,
        options: [
          { id: "sd-none", label: "Sandwich only", priceDelta: 0, available: true },
          { id: "sd-wedges", label: "Sweet potato fries", priceDelta: 99, available: true }
        ]
      }
    ]
  },
  {
    id: "item-halloumi-fries-combo",
    categoryId: "cat-snacks",
    name: "Spiced Wedges & Grilled Cheese Bites",
    nameBn: "\u09B8\u09CD\u09AA\u09BE\u0987\u09B8\u09A1 \u0993\u09AF\u09BC\u09C7\u099C\u09C7\u09B8 \u0993 \u099A\u09BF\u099C \u09AC\u09BE\u0987\u099F\u09B8",
    description: "Paprika-dusted sweet potato fries paired with golden pan-seared halloumi-style cheese cubes and cool roasted garlic herb aioli.",
    basePrice: 189,
    prepTimeMinutes: 11,
    available: true,
    featured: true,
    popular: false,
    archived: false,
    imageUrl: "/src/assets/images/dish_snacks_drink_1798013796621.jpg",
    visualTone: "citrus",
    ingredients: ["Sweet potato", "Halloumi cheese", "Smoked paprika", "Fresh parsley", "Roasted garlic aioli"],
    allergens: ["Dairy", "Egg"],
    nutrition: { calories: 480, protein: 16, carbs: 46, fat: 26 },
    isDemo: true,
    sortOrder: 5,
    updatedAt: "2026-12-23T00:00:00.000Z",
    customizationGroups: [
      {
        id: "grp-dip",
        title: "Dipping Sauce",
        type: "single",
        required: true,
        options: [
          { id: "dp-aioli", label: "Roasted Garlic Aioli", priceDelta: 0, available: true, allergens: ["Egg"] },
          { id: "dp-tahini", label: "Lemon Tahini (Vegan)", priceDelta: 0, available: true, allergens: ["Sesame"] },
          { id: "dp-chili", label: "Smoky Tomato Chutney", priceDelta: 20, available: true }
        ]
      }
    ]
  },
  {
    id: "item-blood-orange-tea",
    categoryId: "cat-drinks",
    name: "Sparkling Blood Orange Iced Tea",
    nameBn: "\u09B8\u09CD\u09AA\u09BE\u09B0\u09CD\u0995\u09B2\u09BF\u0982 \u09AC\u09CD\u09B2\u09BE\u09A1 \u0985\u09B0\u09C7\u099E\u09CD\u099C \u0986\u0987\u09B8\u09A1 \u099F\u09BF",
    description: "Cold-steeped Assam black tea bright with blood orange juice, sparkling water, light cane nectar, and fresh rosemary.",
    basePrice: 129,
    prepTimeMinutes: 4,
    available: true,
    featured: false,
    popular: true,
    archived: false,
    imageUrl: "/src/assets/images/dish_snacks_drink_1798013796621.jpg",
    visualTone: "berry",
    ingredients: ["Assam black tea", "Blood orange juice", "Sparkling water", "Cane syrup", "Fresh rosemary"],
    allergens: [],
    nutrition: { calories: 85, protein: 0, carbs: 21, fat: 0 },
    isDemo: true,
    sortOrder: 6,
    updatedAt: "2026-12-23T00:00:00.000Z",
    customizationGroups: [
      {
        id: "grp-sweet",
        title: "Sweetness",
        type: "single",
        required: true,
        options: [
          { id: "sw-zero", label: "Unsweetened", priceDelta: 0, available: true, caloriesDelta: -60 },
          { id: "sw-half", label: "Half Sweet", priceDelta: 0, available: true, caloriesDelta: -30 },
          { id: "sw-reg", label: "Classic", priceDelta: 0, available: true }
        ]
      },
      {
        id: "grp-size",
        title: "Cup Size",
        type: "single",
        required: true,
        options: [
          { id: "sz-med", label: "Regular (350ml)", priceDelta: 0, available: true },
          { id: "sz-lg", label: "Tall (500ml)", priceDelta: 40, available: true }
        ]
      }
    ]
  },
  {
    id: "item-peri-chicken-bowl",
    categoryId: "cat-protein-bowls",
    name: "Smoky Peri-Peri Power Bowl",
    nameBn: "\u09B8\u09CD\u09AE\u09CB\u0995\u09BF \u09AA\u09C7\u09B0\u09BF-\u09AA\u09C7\u09B0\u09BF \u09AA\u09BE\u0993\u09AF\u09BC\u09BE\u09B0 \u09AC\u09CB\u09B2",
    description: "Seared spiced strips tossed in citrus peri-peri with brown jeera rice, charred corn salsa, black beans, and cool mint-lime crema.",
    basePrice: 329,
    prepTimeMinutes: 17,
    available: true,
    featured: false,
    popular: false,
    archived: false,
    visualTone: "ember",
    ingredients: ["Spiced chicken", "Brown jeera rice", "Black beans", "Charred corn", "Bell pepper", "Lime crema", "Cilantro"],
    allergens: ["Dairy"],
    nutrition: { calories: 670, protein: 51, carbs: 54, fat: 26 },
    isDemo: true,
    sortOrder: 7,
    updatedAt: "2026-12-23T00:00:00.000Z",
    customizationGroups: [
      {
        id: "grp-spice",
        title: "Spice Level",
        type: "single",
        required: true,
        options: [
          { id: "sp-mild", label: "Mild Citrus", priceDelta: 0, available: true },
          { id: "sp-hot", label: "Peri Medium", priceDelta: 0, available: true }
        ]
      }
    ]
  },
  {
    id: "item-harvest-chickpea-bowl",
    categoryId: "cat-healthy-meals",
    name: "Roasted Chickpea & Paneer Plate",
    nameBn: "\u09B0\u09CB\u09B8\u09CD\u099F\u09C7\u09A1 \u099B\u09CB\u09B2\u09BE \u0993 \u09AA\u09A8\u09BF\u09B0 \u09AA\u09CD\u09B2\u09C7\u099F",
    description: "Crisp za\u2019atar chickpeas, roasted carrots, baby spinach, millet-quinoa blend, whipped lemon hummus, and toasted pumpkin seeds.",
    basePrice: 249,
    prepTimeMinutes: 13,
    available: true,
    featured: false,
    popular: false,
    archived: false,
    visualTone: "herb",
    ingredients: ["Chickpeas", "Paneer", "Millet & quinoa", "Baby spinach", "Carrots", "Lemon hummus", "Pumpkin seeds"],
    allergens: ["Dairy", "Sesame"],
    nutrition: { calories: 510, protein: 24, carbs: 58, fat: 19 },
    isDemo: true,
    sortOrder: 8,
    updatedAt: "2026-12-23T00:00:00.000Z",
    customizationGroups: [
      {
        id: "grp-addons",
        title: "Add Protein",
        type: "multi",
        required: false,
        options: [
          { id: "ad-chicken", label: "Grilled herb chicken", priceDelta: 90, available: true },
          { id: "ad-paneer", label: "Extra grilled paneer", priceDelta: 70, available: true, allergens: ["Dairy"] }
        ]
      }
    ]
  },
  {
    id: "item-espresso-protein-shake",
    categoryId: "cat-drinks",
    name: "Cold Brew Cocoa Protein Shake",
    nameBn: "\u0995\u09CB\u09B2\u09CD\u09A1 \u09AC\u09CD\u09B0\u09BF\u0989 \u0995\u09CB\u0995\u09CB \u09AA\u09CD\u09B0\u09CB\u099F\u09BF\u09A8 \u09B6\u09C7\u0995",
    description: "Smooth oat milk blended with Chikmagalur cold brew, dark cocoa, frozen banana, and 28g whey or plant protein.",
    basePrice: 179,
    prepTimeMinutes: 5,
    available: true,
    featured: false,
    popular: false,
    archived: false,
    visualTone: "espresso",
    ingredients: ["Cold brew coffee", "Oat milk", "Banana", "Raw cocoa", "Protein isolate", "Sea salt"],
    allergens: ["Dairy"],
    nutrition: { calories: 290, protein: 28, carbs: 29, fat: 6 },
    isDemo: true,
    sortOrder: 9,
    updatedAt: "2026-12-23T00:00:00.000Z",
    customizationGroups: [
      {
        id: "grp-protein",
        title: "Protein Type",
        type: "single",
        required: true,
        options: [
          { id: "pr-whey", label: "Whey Isolate", priceDelta: 0, available: true, allergens: ["Dairy"] },
          { id: "pr-plant", label: "Pea & Rice Plant Protein", priceDelta: 30, available: true }
        ]
      }
    ]
  }
];
var DEMO_COUPONS = [
  {
    id: "cpn-welcome15",
    code: "WELCOME15",
    description: "15% off first Ruchira order (min \u20B9299)",
    discountType: "percent",
    value: 15,
    minOrder: 299,
    maxUses: 500,
    usedCount: 42,
    validUntil: "2027-06-30",
    active: true
  },
  {
    id: "cpn-ruchira50",
    code: "RUCHIRA50",
    description: "\u20B950 off orders of \u20B9399 or more",
    discountType: "fixed",
    value: 50,
    minOrder: 399,
    maxUses: 200,
    usedCount: 19,
    validUntil: "2027-03-31",
    active: true
  },
  {
    id: "cpn-lunch10",
    code: "LUNCH10",
    description: "10% off midday orders (no minimum)",
    discountType: "percent",
    value: 10,
    minOrder: 0,
    maxUses: 1e3,
    usedCount: 128,
    validUntil: "2027-12-31",
    active: true
  }
];

// server/apiApp.ts
var EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString("hex");
function getSessionSecret() {
  const fromEnv = (process.env.SESSION_SECRET || "").trim();
  return fromEnv.length >= 16 ? fromEnv : EPHEMERAL_SESSION_SECRET;
}
function getEnvPasscode() {
  return (process.env.ADMIN_ACCESS_PASSCODE || "").trim();
}
function getEnvAdminIdentifier() {
  return (process.env.ADMIN_IDENTIFIER || "RAIHAN7478").trim().toUpperCase();
}
function getPaymentProviderKey() {
  return (process.env.PAYMENT_PROVIDER_KEY || "").trim();
}
function getPaymentProviderName() {
  return (process.env.PAYMENT_PROVIDER_NAME || "").trim();
}
function timingSafeEqualString(a, b) {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}
function hashPassword(plain, saltHex) {
  const salt = saltHex ? Buffer.from(saltHex, "hex") : crypto.randomBytes(16);
  const derived = crypto.scryptSync(plain, salt, 64);
  return { hash: derived.toString("hex"), salt: salt.toString("hex") };
}
function verifyPassword(plain, expectedHashHex, saltHex) {
  try {
    const derived = crypto.scryptSync(plain, Buffer.from(saltHex, "hex"), 64);
    const expected = Buffer.from(expectedHashHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}
function verifyToken(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expected = crypto.createHmac("sha256", getSessionSecret()).update(body).digest("base64url");
    const sigBuf = Buffer.from(sig, "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload || typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}
var serverState = {
  ownerClaimedHash: null,
  ownerIdentifierOverride: null,
  ownerDisplayName: "Kitchen Owner",
  staff: [],
  settings: { ...DEFAULT_SETTINGS },
  menuItems: DEMO_MENU_ITEMS.map((item) => ({ ...item })),
  coupons: DEMO_COUPONS.map((c) => ({ ...c })),
  serverAudit: []
};
function getOwnerIdentifier() {
  return serverState.ownerIdentifierOverride || getEnvAdminIdentifier();
}
function recordServerAudit(actor, action, target, summary) {
  serverState.serverAudit.unshift({
    id: `srv-aud-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
    actorId: actor.id,
    actorLabel: actor.label,
    action,
    target,
    summary,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  if (serverState.serverAudit.length > 200) {
    serverState.serverAudit.length = 200;
  }
}
function authStatus() {
  const envConfigured = getEnvPasscode().length > 0;
  const passwordClaimed = serverState.ownerClaimedHash !== null;
  const paymentKey = getPaymentProviderKey();
  const paymentName = getPaymentProviderName();
  return {
    envConfigured,
    passwordClaimed,
    needsSetup: !envConfigured && !passwordClaimed,
    paymentConfigured: paymentKey.length > 0,
    paymentProviderName: paymentName || (paymentKey ? "Configured Provider" : "Demo Mode")
  };
}
function requireStaffAuth(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Management sign-in required." });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Session expired or invalid. Please sign in again." });
    return;
  }
  req.staffSession = payload;
  next();
}
function requireOwnerRole(req, res, next) {
  if (!req.staffSession || req.staffSession.role !== "owner") {
    res.status(403).json({ error: "Owner permission required for access settings." });
    return;
  }
  next();
}
var loginAttempts = /* @__PURE__ */ new Map();
function checkRateLimit(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(key, { count: 1, resetAt: now + 6e4 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}
var setupAdminSchema = z.object({
  identifier: z.string().trim().min(4).max(40).regex(/^[A-Za-z0-9_.\-]+$/),
  displayName: z.string().trim().min(2).max(80).default("Kitchen Owner"),
  password: z.string().min(8).max(128)
});
var loginAdminSchema = z.object({
  identifier: z.string().trim().min(2).max(80),
  password: z.string().min(1).max(128)
});
var quoteRequestSchema = z.object({
  items: z.array(
    z.object({
      menuItemId: z.string().min(1).max(128),
      quantity: z.number().int().min(1).max(50),
      selectedOptionIds: z.array(z.string().max(128)).max(30).default([])
    })
  ).min(1).max(30),
  fulfillmentType: z.enum(["delivery", "pickup"]),
  couponCode: z.string().trim().max(40).optional().default("")
});
var createStaffSchema = z.object({
  identifier: z.string().trim().min(3).max(40).regex(/^[A-Za-z0-9_.\-]+$/),
  displayName: z.string().trim().min(2).max(80),
  role: z.enum(["manager", "kitchen", "support"]),
  password: z.string().min(8).max(128)
});
var updateSettingsSchema = z.object({
  brandName: z.string().trim().min(1).max(80).optional(),
  brandInitials: z.string().trim().min(1).max(4).optional(),
  heroTitle: z.string().trim().min(1).max(160).optional(),
  heroSubtitle: z.string().trim().min(1).max(320).optional(),
  language: z.enum(["en", "bn", "hi", "ta", "te", "mr"]).optional(),
  currencyCode: z.string().trim().min(1).max(8).optional(),
  currencySymbol: z.string().trim().min(1).max(8).optional(),
  taxRate: z.number().min(0).max(50).optional(),
  deliveryFee: z.number().min(0).max(5e3).optional(),
  freeDeliveryThreshold: z.number().min(0).max(5e4).optional(),
  serviceArea: z.string().trim().max(200).optional(),
  contactEmail: z.string().trim().max(180).optional(),
  contactPhone: z.string().trim().max(60).optional(),
  contactAddress: z.string().trim().max(260).optional(),
  openingHours: z.string().trim().max(180).optional(),
  deliveryEnabled: z.boolean().optional(),
  pickupEnabled: z.boolean().optional(),
  showOffersSection: z.boolean().optional(),
  showPopularSection: z.boolean().optional()
});
function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
function calculateQuote(input) {
  let subtotal = 0;
  const verifiedItems = [];
  for (const reqItem of input.items) {
    const product = serverState.menuItems.find((m) => m.id === reqItem.menuItemId && !m.archived);
    if (!product) {
      throw new Error(`Item not found or unavailable: ${reqItem.menuItemId}`);
    }
    if (!product.available) {
      throw new Error(`${product.name} is currently unavailable.`);
    }
    let unitPrice = product.basePrice;
    const validOptionSet = new Set(reqItem.selectedOptionIds);
    for (const group of product.customizationGroups || []) {
      for (const opt of group.options) {
        if (validOptionSet.has(opt.id)) {
          if (!opt.available) {
            throw new Error(`Option "${opt.label}" for ${product.name} is currently unavailable.`);
          }
          unitPrice += opt.priceDelta;
        }
      }
    }
    unitPrice = Math.max(0, round2(unitPrice));
    const lineTotal = round2(unitPrice * reqItem.quantity);
    subtotal = round2(subtotal + lineTotal);
    verifiedItems.push({
      menuItemId: product.id,
      name: product.name,
      quantity: reqItem.quantity,
      unitPrice,
      lineTotal
    });
  }
  let discount = 0;
  let appliedCoupon = null;
  let couponError = null;
  const normalizedCode = (input.couponCode || "").trim().toUpperCase();
  if (normalizedCode) {
    const coupon = serverState.coupons.find((c) => c.code.toUpperCase() === normalizedCode);
    if (!coupon || !coupon.active) {
      couponError = `Coupon "${normalizedCode}" is not valid or inactive.`;
    } else if (coupon.validUntil && new Date(coupon.validUntil).getTime() < Date.now()) {
      couponError = `Coupon "${normalizedCode}" has expired.`;
    } else if (coupon.maxUses !== void 0 && coupon.usedCount >= coupon.maxUses) {
      couponError = `Coupon "${normalizedCode}" has reached its usage limit.`;
    } else if (subtotal < coupon.minOrder) {
      couponError = `Minimum order of ${serverState.settings.currencySymbol}${coupon.minOrder.toFixed(0)} required for ${coupon.code}.`;
    } else {
      discount = coupon.discountType === "percent" ? round2(subtotal * (coupon.value / 100)) : round2(Math.min(subtotal, coupon.value));
      appliedCoupon = coupon.code;
    }
  }
  const taxable = Math.max(0, round2(subtotal - discount));
  const tax = round2(taxable * (serverState.settings.taxRate / 100));
  const deliveryFee = input.fulfillmentType === "delivery" && serverState.settings.deliveryEnabled && taxable < serverState.settings.freeDeliveryThreshold ? round2(serverState.settings.deliveryFee) : 0;
  const total = round2(taxable + tax + deliveryFee);
  return {
    subtotal,
    discount,
    appliedCoupon,
    couponError,
    tax,
    deliveryFee,
    total,
    freeDeliveryThreshold: serverState.settings.freeDeliveryThreshold,
    currencySymbol: serverState.settings.currencySymbol,
    taxRate: serverState.settings.taxRate,
    isServerVerified: true,
    verifiedItems
  };
}
function createApiApp() {
  const app2 = express();
  app2.set("trust proxy", 1);
  app2.disable("x-powered-by");
  const jsonParser = express.json({ limit: "512kb" });
  app2.use((req, res, next) => {
    const existingBody = req.body;
    if (existingBody !== void 0 && existingBody !== null && typeof existingBody === "object" && !Buffer.isBuffer(existingBody)) {
      next();
      return;
    }
    if (typeof existingBody === "string") {
      try {
        req.body = existingBody.trim() ? JSON.parse(existingBody) : {};
        next();
      } catch {
        res.status(400).json({ error: "Invalid JSON request body." });
      }
      return;
    }
    jsonParser(req, res, next);
  });
  app2.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });
  app2.use("/api", (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app2.get("/api/config/status", (_req, res) => {
    res.status(200).json(authStatus());
  });
  app2.post("/api/orders/quote", (req, res) => {
    const parsed = quoteRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid order quote request." });
      return;
    }
    try {
      const quote = calculateQuote(parsed.data);
      res.status(200).json(quote);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "Unable to calculate quote." });
    }
  });
  app2.post("/api/auth/admin/setup", (req, res) => {
    const status = authStatus();
    if (!status.needsSetup) {
      res.status(403).json({
        error: "Initial admin setup is already locked. Sign in with your configured credentials."
      });
      return;
    }
    const parsed = setupAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Provide a valid identifier (4+ characters) and a password of at least 8 characters."
      });
      return;
    }
    const { identifier, displayName, password } = parsed.data;
    const ownerId = identifier.toUpperCase();
    serverState.ownerIdentifierOverride = ownerId;
    serverState.ownerDisplayName = displayName;
    serverState.ownerClaimedHash = hashPassword(password);
    recordServerAudit(
      { id: "owner-primary", label: displayName },
      "ADMIN_CLAIMED",
      ownerId,
      "Initial owner password claimed securely using scrypt hashing."
    );
    const token = signToken({
      sub: "owner-primary",
      identifier: ownerId,
      displayName: serverState.ownerDisplayName,
      role: "owner",
      exp: Date.now() + 8 * 60 * 60 * 1e3
    });
    res.status(200).json({
      token,
      user: {
        id: "owner-primary",
        identifier: ownerId,
        displayName: serverState.ownerDisplayName,
        role: "owner"
      },
      status: authStatus()
    });
  });
  app2.post("/api/auth/admin/login", (req, res) => {
    const clientIp = req.ip || "unknown";
    if (!checkRateLimit(`login:${clientIp}`)) {
      res.status(429).json({ error: "Too many sign-in attempts. Please wait a minute and try again." });
      return;
    }
    const parsed = loginAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Enter both your management identifier and password." });
      return;
    }
    const inputId = parsed.data.identifier.trim().toUpperCase();
    const inputPassword = parsed.data.password;
    const ownerId = getOwnerIdentifier();
    const envPasscode = getEnvPasscode();
    if (inputId === ownerId) {
      if (envPasscode.length === 0 && !serverState.ownerClaimedHash) {
        res.status(428).json({
          code: "SETUP_REQUIRED",
          error: "First-time owner sign-in: choose and confirm a strong password (8+ characters) to activate management access."
        });
        return;
      }
      let valid = false;
      if (envPasscode.length > 0) {
        valid = timingSafeEqualString(inputPassword, envPasscode);
      } else if (serverState.ownerClaimedHash) {
        valid = verifyPassword(
          inputPassword,
          serverState.ownerClaimedHash.hash,
          serverState.ownerClaimedHash.salt
        );
      }
      if (!valid) {
        res.status(401).json({ error: "Invalid sign-in credentials." });
        return;
      }
      const token2 = signToken({
        sub: "owner-primary",
        identifier: ownerId,
        displayName: serverState.ownerDisplayName,
        role: "owner",
        exp: Date.now() + 8 * 60 * 60 * 1e3
      });
      res.status(200).json({
        token: token2,
        user: {
          id: "owner-primary",
          identifier: ownerId,
          displayName: serverState.ownerDisplayName,
          role: "owner"
        }
      });
      return;
    }
    const staff = serverState.staff.find((s) => s.identifier.toUpperCase() === inputId && s.active);
    if (!staff || !verifyPassword(inputPassword, staff.passwordHash, staff.passwordSalt)) {
      res.status(401).json({ error: "Invalid sign-in credentials." });
      return;
    }
    staff.lastLoginAt = (/* @__PURE__ */ new Date()).toISOString();
    const token = signToken({
      sub: staff.id,
      identifier: staff.identifier,
      displayName: staff.displayName,
      role: staff.role,
      exp: Date.now() + 8 * 60 * 60 * 1e3
    });
    res.status(200).json({
      token,
      user: {
        id: staff.id,
        identifier: staff.identifier,
        displayName: staff.displayName,
        role: staff.role
      }
    });
  });
  app2.get("/api/auth/admin/session", requireStaffAuth, (req, res) => {
    const s = req.staffSession;
    res.status(200).json({
      user: {
        id: s.sub,
        identifier: s.identifier,
        displayName: s.displayName,
        role: s.role
      },
      status: authStatus()
    });
  });
  app2.post("/api/admin/catalog/sync", requireStaffAuth, (req, res) => {
    const body = req.body || {};
    if (Array.isArray(body.menuItems) && body.menuItems.length <= 200) {
      serverState.menuItems = body.menuItems.filter(
        (m) => m && typeof m.id === "string" && typeof m.basePrice === "number" && m.basePrice >= 0
      );
    }
    if (Array.isArray(body.coupons) && body.coupons.length <= 100) {
      serverState.coupons = body.coupons.filter(
        (c) => c && typeof c.code === "string" && typeof c.value === "number" && c.value >= 0
      );
    }
    if (body.settings && typeof body.settings === "object") {
      const parsed = updateSettingsSchema.safeParse(body.settings);
      if (parsed.success) {
        serverState.settings = {
          ...serverState.settings,
          ...parsed.data,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
      }
    }
    res.status(200).json({ ok: true });
  });
  app2.get("/api/admin/staff", requireStaffAuth, (_req, res) => {
    const list = [
      {
        id: "owner-primary",
        identifier: getOwnerIdentifier(),
        displayName: serverState.ownerDisplayName,
        role: "owner",
        active: true,
        createdAt: "2026-12-23T00:00:00.000Z"
      },
      ...serverState.staff.map((s) => ({
        id: s.id,
        identifier: s.identifier,
        displayName: s.displayName,
        role: s.role,
        active: s.active,
        createdAt: s.createdAt,
        lastLoginAt: s.lastLoginAt
      }))
    ];
    res.status(200).json({ staff: list, status: authStatus() });
  });
  app2.post("/api/admin/staff", requireStaffAuth, requireOwnerRole, (req, res) => {
    const parsed = createStaffSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid staff account details. Password must be 8+ characters." });
      return;
    }
    const normalizedId = parsed.data.identifier.toUpperCase();
    if (normalizedId === getOwnerIdentifier() || serverState.staff.some((s) => s.identifier.toUpperCase() === normalizedId)) {
      res.status(409).json({ error: "That management identifier is already in use." });
      return;
    }
    const { hash, salt } = hashPassword(parsed.data.password);
    const created = {
      id: `staff-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      identifier: normalizedId,
      displayName: parsed.data.displayName,
      role: parsed.data.role,
      active: true,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    serverState.staff.push(created);
    recordServerAudit(
      { id: req.staffSession.sub, label: req.staffSession.displayName },
      "STAFF_ADDED",
      created.identifier,
      `Added ${created.role} account for ${created.displayName}.`
    );
    res.status(201).json({
      member: {
        id: created.id,
        identifier: created.identifier,
        displayName: created.displayName,
        role: created.role,
        active: created.active,
        createdAt: created.createdAt
      }
    });
  });
  app2.patch("/api/admin/staff/:staffId", requireStaffAuth, requireOwnerRole, (req, res) => {
    const { staffId } = req.params;
    const member = serverState.staff.find((s) => s.id === staffId);
    if (!member) {
      res.status(404).json({ error: "Staff member not found." });
      return;
    }
    if (typeof req.body?.active === "boolean") {
      member.active = req.body.active;
    }
    if (req.body?.role && ["manager", "kitchen", "support"].includes(req.body.role)) {
      member.role = req.body.role;
    }
    recordServerAudit(
      { id: req.staffSession.sub, label: req.staffSession.displayName },
      "STAFF_UPDATED",
      member.identifier,
      `Updated access: role=${member.role}, active=${member.active}.`
    );
    res.status(200).json({ ok: true });
  });
  app2.patch("/api/admin/owner-identifier", requireStaffAuth, requireOwnerRole, (req, res) => {
    const parsed = z.object({ identifier: z.string().trim().min(4).max(40).regex(/^[A-Za-z0-9_.\-]+$/) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Identifier must be 4\u201340 letters, digits, or _ - ." });
      return;
    }
    const previous = getOwnerIdentifier();
    const nextId = parsed.data.identifier.toUpperCase();
    serverState.ownerIdentifierOverride = nextId;
    recordServerAudit(
      { id: req.staffSession.sub, label: req.staffSession.displayName },
      "IDENTIFIER_CHANGED",
      nextId,
      `Updated owner login identifier from ${previous} to ${nextId}.`
    );
    res.status(200).json({ identifier: nextId });
  });
  app2.get("/api/admin/audit", requireStaffAuth, (_req, res) => {
    res.status(200).json({ logs: serverState.serverAudit });
  });
  app2.post("/api/admin/audit", requireStaffAuth, (req, res) => {
    const parsed = z.object({
      action: z.string().min(1).max(80),
      target: z.string().min(1).max(160),
      summary: z.string().min(1).max(400)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid audit entry." });
      return;
    }
    recordServerAudit(
      { id: req.staffSession.sub, label: req.staffSession.displayName },
      parsed.data.action,
      parsed.data.target,
      parsed.data.summary
    );
    res.status(201).json({ ok: true });
  });
  app2.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  app2.use((err, req, res, next) => {
    const isApiRequest = req.path.startsWith("/api") || (req.originalUrl || "").startsWith("/api");
    if (!isApiRequest) {
      next(err);
      return;
    }
    if (err instanceof SyntaxError && "status" in err && err.status === 400) {
      res.status(400).json({ error: "Invalid JSON request body." });
      return;
    }
    console.error("API error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error." });
    }
  });
  return app2;
}

// server/vercelHandler.ts
var app = createApiApp();
function restoreApiUrl(req) {
  const rawUrl = req.url || "/";
  const [pathname, search = ""] = rawUrl.split("?");
  if (!pathname.startsWith("/api/index")) {
    return;
  }
  const params = new URLSearchParams(search);
  const rewrittenPath = params.get("__path");
  if (rewrittenPath) {
    params.delete("__path");
    const cleanSubPath = rewrittenPath.replace(/^\/+/, "");
    const remainingQuery = params.toString();
    req.url = `/api/${cleanSubPath}${remainingQuery ? `?${remainingQuery}` : ""}`;
    return;
  }
  const originalHeader = req.headers["x-vercel-original-url"] || req.headers["x-forwarded-uri"];
  if (originalHeader && originalHeader.startsWith("/api/")) {
    req.url = originalHeader;
  }
}
function handler(req, res) {
  try {
    restoreApiUrl(req);
    app(req, res);
  } catch (err) {
    console.error("Vercel API invocation error:", err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.end(JSON.stringify({ error: "Internal server error." }));
    }
  }
}
export {
  handler as default
};
