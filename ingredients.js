'use strict';

// Pure offline culinary parsing, scaling, unit conversion & ingredient density engine.
// Zero external dependencies; works identically in browsers, offline HTML, and Node tests.
const RecipeEngine = (() => {
  // Standard kitchen cup volume options (ml)
  const CUP_STANDARDS = {
    us: { id: 'us', ml: 240, labelEn: 'US Kitchen (240 ml)', labelZh: '美式標準杯 (240 ml)' },
    metric: { id: 'metric', ml: 250, labelEn: 'Metric (250 ml)', labelZh: '公制量杯 (250 ml)' },
    jp: { id: 'jp', ml: 200, labelEn: 'Japanese / Taiwan (200 ml)', labelZh: '日式 / 台灣量杯 (200 ml)' }
  };

  // Densities expressed in g/ml (based on standard culinary references: King Arthur Baking & USDA).
  const DENSITIES = [
    { id: 'all-purpose-flour', en: 'All-purpose flour', zh: '中筋麵粉', gPerMl: 120 / 240,
      keys: ['all-purpose flour', 'all purpose flour', 'ap flour', 'plain flour', 'universal flour', '中筋麵粉', '中筋面粉', '通用麵粉', '通用面粉', '麵粉', '面粉', 'flour', '薄力粉', '小麦粉', 'farine', 'mehl', 'harina'] },
    { id: 'bread-flour', en: 'Bread flour', zh: '高筋麵粉', gPerMl: 127 / 240,
      keys: ['bread flour', 'strong flour', 'high-protein flour', '高筋麵粉', '高筋面粉', '強力粉'] },
    { id: 'cake-flour', en: 'Cake flour', zh: '低筋麵粉', gPerMl: 113 / 240,
      keys: ['cake flour', 'pastry flour', 'soft flour', '低筋麵粉', '低筋面粉', '低粉'] },
    { id: 'whole-wheat-flour', en: 'Whole wheat flour', zh: '全麥麵粉', gPerMl: 128 / 240,
      keys: ['whole wheat flour', 'wholemeal flour', 'whole grain flour', '全麥麵粉', '全麦面粉', '全麥粉', '全粒粉'] },
    { id: 'almond-flour', en: 'Almond flour', zh: '杏仁粉', gPerMl: 96 / 240,
      keys: ['almond flour', 'almond meal', '杏仁粉'] },
    { id: 'rice-flour', en: 'Rice flour', zh: '在來米粉／糯米粉', gPerMl: 145 / 240,
      keys: ['glutinous rice flour', 'rice flour', '糯米粉', '在來米粉', '在来米粉', '粘米粉', '米粉'] },
    { id: 'cornstarch', en: 'Cornstarch / Tapioca starch', zh: '玉米粉／太白粉', gPerMl: 128 / 240,
      keys: ['cornstarch', 'corn starch', 'potato starch', 'tapioca starch', 'arrowroot', '玉米粉', '太白粉', '地瓜粉', '樹薯粉', '木薯粉', '生粉', '澱粉', '淀粉', '片栗粉'] },
    { id: 'cocoa-powder', en: 'Cocoa powder', zh: '可可粉', gPerMl: 85 / 240,
      keys: ['dutch cocoa', 'cocoa powder', 'cacao powder', 'unsweetened cocoa', '可可粉', '純可可粉', 'ココア'] },
    { id: 'matcha', en: 'Matcha powder', zh: '抹茶粉', gPerMl: 80 / 240,
      keys: ['matcha powder', 'matcha', '抹茶粉', '抹茶'] },
    { id: 'milk-powder', en: 'Milk powder', zh: '奶粉', gPerMl: 100 / 240,
      keys: ['milk powder', 'dry milk', '全脂奶粉', '脫脂奶粉', '奶粉'] },
    { id: 'rolled-oats', en: 'Rolled oats', zh: '燕麥片', gPerMl: 90 / 240,
      keys: ['rolled oats', 'old-fashioned oats', 'quick oats', 'oatmeal', 'oats', '燕麥片', '燕麦片', '燕麥', '燕麦', 'オートミール'] },
    { id: 'breadcrumbs', en: 'Breadcrumbs / Panko', zh: '麵包粉', gPerMl: 108 / 240,
      keys: ['panko breadcrumbs', 'breadcrumbs', 'bread crumbs', 'panko', '麵包粉', '面包粉', 'パン粉'] },
    { id: 'powdered-sugar', en: 'Powdered sugar', zh: '糖粉', gPerMl: 120 / 240,
      keys: ['powdered sugar', 'icing sugar', 'confectioners sugar', "confectioners' sugar", '糖粉', '防潮糖粉', '粉砂糖'] },
    { id: 'brown-sugar', en: 'Brown sugar (packed)', zh: '黑糖／紅糖（壓實）', gPerMl: 213 / 240,
      keys: ['dark brown sugar', 'light brown sugar', 'brown sugar', 'muscovado', '黑糖', '紅糖', '红糖', '黃糖', '黄糖', '三溫糖', '黒糖'] },
    { id: 'granulated-sugar', en: 'Granulated sugar', zh: '細砂糖／白糖', gPerMl: 200 / 240,
      keys: ['granulated sugar', 'white sugar', 'caster sugar', 'cane sugar', 'raw sugar', '細砂糖', '细砂糖', '白砂糖', '二號砂糖', '二砂', '砂糖', '白糖', '上白糖', 'sugar', 'sucre', 'zucker', 'azúcar'] },
    { id: 'honey', en: 'Honey', zh: '蜂蜜', gPerMl: 340 / 240,
      keys: ['honey', '蜂蜜', 'はちみつ', 'miel'] },
    { id: 'maple-syrup', en: 'Maple syrup', zh: '楓糖漿', gPerMl: 315 / 240,
      keys: ['maple syrup', '楓糖漿', '枫糖浆', '楓糖', 'メープルシロップ'] },
    { id: 'corn-syrup', en: 'Corn syrup / Maltose', zh: '玉米糖漿／麥芽糖', gPerMl: 328 / 240,
      keys: ['corn syrup', 'golden syrup', 'maltose', 'agave', '玉米糖漿', '麥芽糖', '水飴'] },
    { id: 'molasses', en: 'Molasses', zh: '糖蜜', gPerMl: 330 / 240,
      keys: ['molasses', 'treacle', '糖蜜'] },
    { id: 'butter', en: 'Butter', zh: '奶油', gPerMl: 227 / 240,
      keys: ['unsalted butter', 'salted butter', 'melted butter', 'softened butter', 'butter', '無鹽奶油', '无盐奶油', '有鹽奶油', '有盐奶油', '發酵奶油', '奶油', '黃油', '黄油', '牛油', 'バター', 'beurre'] },
    { id: 'peanut-butter', en: 'Peanut butter', zh: '花生醬', gPerMl: 258 / 240,
      keys: ['peanut butter', 'almond butter', 'tahini', 'sesame paste', '花生醬', '花生酱', '芝麻醬', '芝麻酱'] },
    { id: 'oil', en: 'Cooking oil', zh: '液態油（橄欖／沙拉／香油）', gPerMl: 218 / 240,
      keys: ['olive oil', 'vegetable oil', 'canola oil', 'sesame oil', 'sunflower oil', 'avocado oil', 'coconut oil', 'neutral oil', 'cooking oil', 'oil', '橄欖油', '橄榄油', '沙拉油', '植物油', '葵花油', '芥花油', '酪梨油', '椰子油', '芝麻油', '香油', '麻油', '食用油', '油', 'サラダ油', 'オリーブオイル'] },
    { id: 'water', en: 'Water', zh: '水', gPerMl: 1.0,
      keys: ['warm water', 'cold water', 'ice water', 'hot water', 'boiling water', 'water', '溫水', '温水', '冰水', '冷水', '熱水', '热水', '開水', '开水', '清水', '水', 'eau', 'wasser'] },
    { id: 'milk', en: 'Milk / Soy milk', zh: '牛奶／豆漿', gPerMl: 1.03,
      keys: ['whole milk', 'skim milk', 'almond milk', 'oat milk', 'soy milk', 'milk', '鮮奶', '鲜奶', '全脂牛奶', '低脂牛奶', '牛奶', '豆漿', '豆浆', '牛乳', 'lait'] },
    { id: 'heavy-cream', en: 'Heavy cream', zh: '鮮奶油', gPerMl: 0.99,
      keys: ['heavy whipping cream', 'whipping cream', 'heavy cream', 'double cream', 'fresh cream', '動物性鮮奶油', '鮮奶油', '淡奶油', '生クリーム'] },
    { id: 'coconut-milk', en: 'Coconut milk', zh: '椰奶', gPerMl: 1.01,
      keys: ['coconut milk', 'coconut cream', '椰奶', '椰漿', '椰浆'] },
    { id: 'yogurt', en: 'Yogurt / Buttermilk', zh: '優格／酪奶', gPerMl: 1.02,
      keys: ['greek yogurt', 'plain yogurt', 'yogurt', 'yoghurt', 'buttermilk', '無糖優格', '優格', '酸奶', '優酪乳', '酪奶', 'ヨーグルト'] },
    { id: 'sour-cream', en: 'Sour cream', zh: '酸奶油', gPerMl: 0.96,
      keys: ['sour cream', 'crème fraîche', '酸奶油'] },
    { id: 'cream-cheese', en: 'Cream cheese', zh: '奶油乳酪', gPerMl: 232 / 240,
      keys: ['cream cheese', 'mascarpone', 'ricotta', '奶油乳酪', '奶油芝士', '馬斯卡彭', 'クリームチーズ'] },
    { id: 'shredded-cheese', en: 'Shredded / Grated cheese', zh: '起司絲／起司粉', gPerMl: 100 / 240,
      keys: ['shredded cheese', 'grated parmesan', 'parmesan cheese', 'parmesan', 'cheddar', 'mozzarella', '起司絲', '起司粉', '乳酪絲', '芝士碎', '帕瑪森起司', '帕瑪森'] },
    { id: 'mayonnaise', en: 'Mayonnaise', zh: '美乃滋', gPerMl: 220 / 240,
      keys: ['mayonnaise', 'mayo', '美乃滋', '沙拉醬', '蛋黃醬', 'マヨネーズ'] },
    { id: 'soy-sauce', en: 'Soy sauce', zh: '醬油', gPerMl: 1.15,
      keys: ['dark soy sauce', 'light soy sauce', 'soy sauce', 'tamari', '薄鹽醬油', '醬油膏', '生抽', '老抽', '醬油', '酱油', '醤油'] },
    { id: 'oyster-sauce', en: 'Oyster sauce', zh: '蠔油', gPerMl: 1.28,
      keys: ['oyster sauce', '蠔油', '蚝油', 'オイスターソース'] },
    { id: 'fish-sauce', en: 'Fish sauce', zh: '魚露', gPerMl: 1.16,
      keys: ['fish sauce', '魚露', '鱼露', 'ナンプラー'] },
    { id: 'miso', en: 'Miso paste', zh: '味噌', gPerMl: 275 / 240,
      keys: ['miso paste', 'white miso', 'red miso', 'miso', '白味噌', '紅味噌', '味噌', 'みそ'] },
    { id: 'vinegar', en: 'Vinegar', zh: '醋', gPerMl: 1.01,
      keys: ['apple cider vinegar', 'balsamic vinegar', 'rice vinegar', 'white vinegar', 'black vinegar', 'vinegar', '蘋果醋', '烏醋', '黑醋', '白醋', '米醋', '陳醋', '醋', '酢'] },
    { id: 'mirin', en: 'Mirin', zh: '味霖', gPerMl: 1.10,
      keys: ['mirin', '味霖', '味醂', 'みりん'] },
    { id: 'cooking-wine', en: 'Rice wine / Broth / Stock', zh: '米酒／高湯', gPerMl: 1.00,
      keys: ['chicken broth', 'beef broth', 'vegetable broth', 'chicken stock', 'rice wine', 'shaoxing wine', 'sake', 'broth', 'stock', '高湯', '高汤', '雞高湯', '米酒', '料理米酒', '紹興酒', '清酒', '酒', 'だし'] },
    { id: 'tomato-paste', en: 'Tomato paste', zh: '番茄糊', gPerMl: 262 / 240,
      keys: ['tomato paste', '番茄糊', '番茄膏'] },
    { id: 'ketchup', en: 'Ketchup', zh: '番茄醬', gPerMl: 1.00,
      keys: ['ketchup', 'tomato sauce', '番茄醬', '番茄酱', 'ケチャップ'] },
    { id: 'kosher-salt', en: 'Kosher / Flaky salt', zh: '粗鹽／海鹽', gPerMl: 0.72,
      keys: ['kosher salt', 'flaky salt', 'coarse salt', '粗鹽', '海鹽', '海盐'] },
    { id: 'salt', en: 'Table salt', zh: '細鹽／食鹽', gPerMl: 1.22,
      keys: ['table salt', 'fine salt', 'sea salt', 'salt', '細鹽', '食鹽', '盐', '鹽', 'sel', 'salz'] },
    { id: 'baking-powder', en: 'Baking powder', zh: '泡打粉', gPerMl: 0.80,
      keys: ['baking powder', '泡打粉', 'ベーキングパウダー'] },
    { id: 'baking-soda', en: 'Baking soda', zh: '小蘇打粉', gPerMl: 0.92,
      keys: ['baking soda', 'bicarbonate of soda', '小蘇打粉', '小蘇打', '小苏打', '重曹'] },
    { id: 'yeast', en: 'Instant / Dry yeast', zh: '酵母粉', gPerMl: 0.62,
      keys: ['instant yeast', 'active dry yeast', 'dry yeast', 'yeast', '速發酵母', '乾酵母', '酵母粉', '酵母'] },
    { id: 'vanilla-extract', en: 'Vanilla extract', zh: '香草精', gPerMl: 0.88,
      keys: ['vanilla extract', 'vanilla essence', 'vanilla', '香草精', '香草莢醬'] },
    { id: 'cinnamon', en: 'Ground cinnamon / Spices', zh: '肉桂粉', gPerMl: 0.56,
      keys: ['ground cinnamon', 'cinnamon', 'five spice', 'curry powder', 'paprika', '肉桂粉', '五香粉', '咖哩粉'] },
    { id: 'black-pepper', en: 'Black pepper', zh: '黑胡椒', gPerMl: 0.48,
      keys: ['black pepper', 'white pepper', 'pepper', '黑胡椒', '白胡椒', '胡椒粉', '胡椒'] },
    { id: 'garlic-powder', en: 'Garlic / Onion powder', zh: '蒜粉／洋蔥粉', gPerMl: 0.62,
      keys: ['garlic powder', 'onion powder', '蒜粉', '洋蔥粉'] },
    { id: 'rice', en: 'Uncooked rice', zh: '白米', gPerMl: 185 / 240,
      keys: ['uncooked rice', 'white rice', 'jasmine rice', 'sushi rice', 'basmati rice', 'rice', '白米', '糯米', '長米', '米'] },
    { id: 'brown-rice', en: 'Brown rice', zh: '糙米', gPerMl: 195 / 240,
      keys: ['brown rice', '糙米'] },
    { id: 'chocolate-chips', en: 'Chocolate chips', zh: '巧克力豆', gPerMl: 170 / 240,
      keys: ['chocolate chips', 'choc chips', 'chopped chocolate', 'dark chocolate', '巧克力豆', '巧克力碎', '可可豆', '巧克力'] },
    { id: 'nuts', en: 'Chopped nuts', zh: '堅果（核桃／杏仁／腰果）', gPerMl: 120 / 240,
      keys: ['walnuts', 'almonds', 'pecans', 'cashews', 'peanuts', 'hazelnuts', 'nuts', '核桃', '杏仁', '胡桃', '腰果', '花生', '堅果', '坚果'] },
    { id: 'raisins', en: 'Raisins / Dried fruit', zh: '葡萄乾／果乾', gPerMl: 145 / 240,
      keys: ['dried cranberries', 'raisins', 'currants', '葡萄乾', '蔓越莓乾', '果乾'] },
    { id: 'sesame-seeds', en: 'Sesame seeds', zh: '白芝麻／黑芝麻', gPerMl: 144 / 240,
      keys: ['sesame seeds', 'white sesame', 'black sesame', '白芝麻', '黑芝麻', '芝麻'] },
    { id: 'lemon-juice', en: 'Lemon / Lime juice', zh: '檸檬汁', gPerMl: 1.02,
      keys: ['lemon juice', 'lime juice', 'orange juice', '檸檬汁', '莱姆汁', '柳橙汁'] }
  ];

  // Build sorted lookup table (longest keyword first so specifics beat generics)
  const KEYWORD_INDEX = [];
  for (const item of DENSITIES) {
    for (const k of item.keys) {
      KEYWORD_INDEX.push({ key: k.toLowerCase(), isCjk: /[\u3040-\u9fff]/.test(k), item });
    }
  }
  KEYWORD_INDEX.sort((a, b) => b.key.length - a.key.length);

  function matchDensity(text) {
    if (!text) return null;
    const lower = text.toLowerCase();
    for (const entry of KEYWORD_INDEX) {
      if (entry.isCjk) {
        if (lower.includes(entry.key)) return entry.item;
      } else {
        const escaped = entry.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`(?:^|[^a-z])${escaped}(?:$|[^a-z])`, 'i');
        if (re.test(lower)) return entry.item;
      }
    }
    return null;
  }

  // Unit definitions: base volume = ml (using selected cup standard), base mass = g.
  const UNITS = [
    // Volume
    { id: 'cup', kind: 'vol', toBase: cup => cup, zh: '杯', en: 'cup', enPl: 'cups',
      tokens: ['cups', 'cup', 'c.', 'c', '量杯', '杯'] },
    { id: 'tbsp', kind: 'vol', toBase: () => 15, zh: '大匙', en: 'tbsp', enPl: 'tbsp',
      tokens: ['tablespoons', 'tablespoon', 'tbsp.', 'tbsp', 'tbs.', 'tbs', 'T', '大匙', '湯匙', '汤匙', '大さじ'] },
    { id: 'tsp', kind: 'vol', toBase: () => 5, zh: '小匙', en: 'tsp', enPl: 'tsp',
      tokens: ['teaspoons', 'teaspoon', 'tsp.', 'tsp', 't.', 't', '小匙', '茶匙', '小さじ'] },
    { id: 'floz', kind: 'vol', toBase: () => 29.5735, zh: '液量盎司', en: 'fl oz', enPl: 'fl oz',
      tokens: ['fluid ounces', 'fluid ounce', 'fl. oz.', 'fl oz', 'floz', '液量盎司'] },
    { id: 'l', kind: 'vol', toBase: () => 1000, zh: '公升', en: 'L', enPl: 'L',
      tokens: ['liters', 'liter', 'litres', 'litre', 'L', 'l', '公升', '升'] },
    { id: 'ml', kind: 'vol', toBase: () => 1, zh: 'ml', en: 'ml', enPl: 'ml',
      tokens: ['milliliters', 'milliliter', 'millilitres', 'millilitre', 'ml', 'mL', 'cc', 'c.c.', '毫升', '西西'] },
    // Mass
    { id: 'kg', kind: 'mass', toBase: () => 1000, zh: '公斤', en: 'kg', enPl: 'kg',
      tokens: ['kilograms', 'kilogram', 'kgs', 'kg', '公斤', '千克'] },
    { id: 'g', kind: 'mass', toBase: () => 1, zh: '克', en: 'g', enPl: 'g',
      tokens: ['grams', 'gram', 'g.', 'g', '公克', '克'] },
    { id: 'mg', kind: 'mass', toBase: () => 0.001, zh: '毫克', en: 'mg', enPl: 'mg',
      tokens: ['milligrams', 'milligram', 'mg', '毫克'] },
    { id: 'lb', kind: 'mass', toBase: () => 453.592, zh: '磅', en: 'lb', enPl: 'lb',
      tokens: ['pounds', 'pound', 'lbs.', 'lbs', 'lb.', 'lb', '磅'] },
    { id: 'oz', kind: 'mass', toBase: () => 28.3495, zh: '盎司', en: 'oz', enPl: 'oz',
      tokens: ['ounces', 'ounce', 'oz.', 'oz', '盎司', '安士'] },
    // Taiwan traditional weight (兩/台兩 = 37.5g, 斤/台斤 = 600g? Keep clean — skip ambiguous 兩/斤 unless explicit 台兩/台斤)
    { id: 'tliang', kind: 'mass', toBase: () => 37.5, zh: '台兩', en: 'tael', enPl: 'taels',
      tokens: ['台兩', '台两'] },
    { id: 'tjin', kind: 'mass', toBase: () => 600, zh: '台斤', en: 'catty', enPl: 'catties',
      tokens: ['台斤'] },
    // Count / Culinary units (scale quantity, do not density-convert)
    { id: 'pinch', kind: 'count', toBase: () => 1, zh: '撮', en: 'pinch', enPl: 'pinches',
      tokens: ['pinches', 'pinch', '撮', '少許撮'] },
    { id: 'dash', kind: 'count', toBase: () => 1, zh: '滴', en: 'dash', enPl: 'dashes',
      tokens: ['dashes', 'dash', 'drops', 'drop', '滴'] },
    { id: 'clove', kind: 'count', toBase: () => 1, zh: '瓣', en: 'clove', enPl: 'cloves',
      tokens: ['cloves', 'clove', '瓣'] },
    { id: 'egg', kind: 'count', toBase: () => 1, zh: '顆', en: 'egg', enPl: 'eggs',
      tokens: ['顆', '颗', '個', '个', '枚', '隻', '只', '粒'] },
    { id: 'piece', kind: 'count', toBase: () => 1, zh: '片', en: 'piece', enPl: 'pieces',
      tokens: ['pieces', 'piece', 'slices', 'slice', '片', '塊', '块', '條', '条', '根', '支', '段', '包', '袋', '罐', '束', '把', '份'] },
    { id: 'stick', kind: 'mass', toBase: () => 113.4, zh: '條奶油(113g)', en: 'stick', enPl: 'sticks',
      tokens: ['sticks', 'stick'] },
    { id: 'can', kind: 'count', toBase: () => 1, zh: '罐', en: 'can', enPl: 'cans',
      tokens: ['cans', 'can'] }
  ];

  // Build unit token regex map (preserve case for 'T' vs 't'!)
  const UNIT_BY_ID = Object.fromEntries(UNITS.map(u => [u.id, u]));
  const UNIT_TOKENS = [];
  for (const u of UNITS) {
    for (const tok of u.tokens) UNIT_TOKENS.push({ tok, unit: u, isCjk: /[\u3040-\u9fff]/.test(tok) });
  }
  UNIT_TOKENS.sort((a, b) => b.tok.length - a.tok.length);

  function matchUnitPrefix(str) {
    const trimmed = str.replace(/^\s+/, '');
    if (!trimmed) return null;
    for (const { tok, unit, isCjk } of UNIT_TOKENS) {
      if (isCjk) {
        if (trimmed.startsWith(tok)) {
          return { unit, token: tok, rest: trimmed.slice(tok.length) };
        }
      } else {
        // Case-sensitive ONLY for single-letter T (tbsp) vs t (tsp)
        const exactSingle = tok === 'T' || tok === 't';
        const candidate = trimmed.slice(0, tok.length);
        const eq = exactSingle ? candidate === tok : candidate.toLowerCase() === tok.toLowerCase();
        if (eq) {
          const after = trimmed.slice(tok.length);
          // Require boundary after Latin unit (space, punctuation, CJK, or end)
          if (after === '' || /^[\s,.;:)\/\-–—(\u3000-\u9fff]/.test(after)) {
            return { unit, token: candidate, rest: after };
          }
        }
      }
    }
    return null;
  }

  const UNICODE_FRACS = {
    '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4',
    '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5', '⅙': '1/6',
    '⅚': '5/6', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8'
  };

  function replaceUnicodeFracs(s) {
    return s.replace(/(\d)\s*([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])/g, (_, n, f) => n + ' ' + UNICODE_FRACS[f])
      .replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, f => UNICODE_FRACS[f]);
  }

  function parseNumberExpr(str) {
    if (!str) return NaN;
    let s = replaceUnicodeFracs(String(str).trim())
      .replace(/[又]/g, ' ')
      .replace(/半/g, '1/2')
      .replace(/兩|两/g, '2')
      .replace(/一/g, '1')
      .trim();
    if (!s) return NaN;
    // Mixed fraction: "1 1/2" or "1-1/2"
    let m = /^(\d+)\s*[-\s]\s*(\d+)\s*\/\s*(\d+)$/.exec(s);
    if (m) {
      const den = Number(m[3]);
      return den ? Number(m[1]) + Number(m[2]) / den : NaN;
    }
    // Fraction: "3/4"
    m = /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(s);
    if (m) {
      const den = Number(m[2]);
      return den ? Number(m[1]) / den : NaN;
    }
    // Plain number
    if (/^\d+(?:\.\d+)?$/.test(s)) return Number(s);
    return NaN;
  }

  const KITCHEN_FRACS = [
    [0, ''], [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [3 / 8, '⅜'],
    [1 / 2, '½'], [5 / 8, '⅝'], [2 / 3, '⅔'], [3 / 4, '¾'], [7 / 8, '⅞'], [1, '']
  ];

  function formatNumber(n, useFractions = true, allowEighths = false) {
    if (!Number.isFinite(n)) return '';
    if (n === 0) return '0';
    if (!useFractions) {
      if (n >= 100) return String(Math.round(n));
      if (n >= 10) return trimZero(n.toFixed(1));
      return trimZero(n.toFixed(2));
    }
    const whole = Math.floor(n + 1e-9);
    const rem = n - whole;
    if (rem < 0.04) return whole === 0 ? formatDecimal(n) : String(whole);
    const pool = allowEighths ? KITCHEN_FRACS : KITCHEN_FRACS.filter(([v]) => v !== 1 / 8 && v !== 3 / 8 && v !== 5 / 8 && v !== 7 / 8);
    let best = pool[0], bestDiff = Infinity;
    for (const entry of pool) {
      const d = Math.abs(rem - entry[0]);
      if (d < bestDiff) { bestDiff = d; best = entry; }
    }
    if (bestDiff <= 0.055) {
      if (best[0] === 1) return String(whole + 1);
      if (best[0] === 0) return whole === 0 ? formatDecimal(n) : String(whole);
      return whole > 0 ? `${whole} ${best[1]}` : best[1];
    }
    return formatDecimal(n);
  }

  function formatDecimal(n) {
    if (n >= 100) return String(Math.round(n));
    if (n >= 10) return trimZero(n.toFixed(1));
    if (n >= 1) return trimZero(n.toFixed(2));
    return trimZero(n.toFixed(2));
  }

  function trimZero(s) {
    return s.replace(/\.0+$|(\.\d*[1-9])0+$/, '$1');
  }

  function formatMetricMass(g) {
    if (g >= 1000) return { val: trimZero((g / 1000).toFixed(2)), unitId: 'kg', num: g / 1000 };
    if (g >= 10) return { val: String(Math.round(g)), unitId: 'g', num: Math.round(g) };
    if (g >= 1) return { val: trimZero(g.toFixed(1)), unitId: 'g', num: g };
    return { val: trimZero(g.toFixed(2)), unitId: 'g', num: g };
  }

  function formatMetricVol(ml) {
    if (ml >= 1000) return { val: trimZero((ml / 1000).toFixed(2)), unitId: 'l', num: ml / 1000 };
    if (ml >= 10) return { val: String(Math.round(ml)), unitId: 'ml', num: Math.round(ml) };
    if (ml >= 1) return { val: trimZero(ml.toFixed(1)), unitId: 'ml', num: ml };
    return { val: trimZero(ml.toFixed(2)), unitId: 'ml', num: ml };
  }

  function formatUsVol(ml, cupMl, useFractions) {
    if (ml >= cupMl * 0.24) {
      return { val: formatNumber(ml / cupMl, useFractions, false), unitId: 'cup', num: ml / cupMl };
    }
    if (ml >= 14) {
      return { val: formatNumber(ml / 15, useFractions, false), unitId: 'tbsp', num: ml / 15 };
    }
    return { val: formatNumber(ml / 5, useFractions, true), unitId: 'tsp', num: ml / 5 };
  }

  function formatUnitLabel(unitId, num, lang) {
    const u = UNIT_BY_ID[unitId];
    if (!u) return unitId;
    if (lang === 'zh-TW' || lang === 'zh-CN') {
      if (unitId === 'stick') return lang === 'zh-CN' ? '条黄油(113g)' : '條奶油(113g)';
      if (unitId === 'tliang') return lang === 'zh-CN' ? '台两' : '台兩';
      if (unitId === 'egg') return lang === 'zh-CN' ? '颗' : '顆';
      return u.zh;
    }
    return Math.abs(num - 1) < 0.01 || num <= 1 ? u.en : u.enPl;
  }

  // Convert a quantity from unitId to target outputMode ('original' | 'metric' | 'us').
  function convertValue(value, unit, density, mode, cupMl, useFractions, lang, rawUnitToken = '') {
    if (!unit) return { text: formatNumber(value, useFractions, true), unitText: '', approx: false };
    if (mode === 'original' || unit.kind === 'count') {
      const unitId = unit.id;
      const isMetricUnit = unitId === 'g' || unitId === 'kg' || unitId === 'mg' || unitId === 'ml' || unitId === 'l';
      const valText = isMetricUnit ? formatDecimal(value) : formatNumber(value, useFractions, unitId === 'tsp');
      const keepRawCount = unit.kind === 'count' && rawUnitToken && /[\u3040-\u9fff]/.test(rawUnitToken);
      return { text: valText, unitText: keepRawCount ? rawUnitToken : formatUnitLabel(unitId, value, lang), approx: false };
    }

    if (mode === 'metric') {
      if (unit.kind === 'mass') {
        const grams = value * unit.toBase(cupMl);
        const f = formatMetricMass(grams);
        return { text: f.val, unitText: formatUnitLabel(f.unitId, f.num, lang), approx: unit.id !== 'g' && unit.id !== 'kg' && unit.id !== 'mg' };
      }
      if (unit.kind === 'vol') {
        const ml = value * unit.toBase(cupMl);
        if (density) {
          const grams = ml * density.gPerMl;
          const f = formatMetricMass(grams);
          return { text: f.val, unitText: formatUnitLabel(f.unitId, f.num, lang), approx: true, convertedByDensity: true };
        }
        const f = formatMetricVol(ml);
        return { text: f.val, unitText: formatUnitLabel(f.unitId, f.num, lang), approx: unit.id !== 'ml' && unit.id !== 'l' };
      }
    }

    if (mode === 'us') {
      if (unit.kind === 'vol') {
        const ml = value * unit.toBase(cupMl);
        const f = formatUsVol(ml, cupMl, useFractions);
        return { text: f.val, unitText: formatUnitLabel(f.unitId, f.num, lang), approx: unit.id === 'ml' || unit.id === 'l' };
      }
      if (unit.kind === 'mass') {
        const grams = value * unit.toBase(cupMl);
        if (density) {
          const ml = grams / density.gPerMl;
          const f = formatUsVol(ml, cupMl, useFractions);
          return { text: f.val, unitText: formatUnitLabel(f.unitId, f.num, lang), approx: true, convertedByDensity: true };
        }
        // Fallback to oz / lb when no density match
        if (grams >= 450) {
          const lbs = grams / 453.592;
          return { text: formatNumber(lbs, useFractions, false), unitText: formatUnitLabel('lb', lbs, lang), approx: true };
        }
        const oz = grams / 28.3495;
        return { text: formatDecimal(oz), unitText: formatUnitLabel('oz', oz, lang), approx: true };
      }
    }
    return { text: formatNumber(value, useFractions, true), unitText: formatUnitLabel(unit.id, value, lang), approx: false };
  }

  // Oven temperature converter (never scales temperatures by multiplier!).
  function convertTemperaturesInLine(line, mode) {
    if (mode === 'original') return line;
    if (mode === 'metric') {
      return line.replace(/(\d{2,3})\s*°?\s*(?:F|℉|degrees?\s*F(?:ahrenheit)?)\b/gi, (m, num) => {
        const f = Number(num);
        if (f < 100 || f > 600) return m;
        const c = Math.round(((f - 32) * 5) / 9 / 5) * 5;
        return `≈ ${c}°C`;
      });
    }
    if (mode === 'us') {
      return line.replace(/(\d{2,3})\s*°?\s*(?:C|℃|degrees?\s*C(?:elsius)?)\b/gi, (m, num) => {
        const c = Number(num);
        if (c < 40 || c > 320) return m;
        const f = Math.round((c * 9 / 5 + 32) / 5) * 5;
        return `≈ ${f}°F`;
      });
    }
    return line;
  }

  // Leading quantity regex (supports unicode fractions, mixed fractions, ranges, Chinese half/numerals).
  const QTY_ATOM = '(?:\\d+\\s*[\\-\\s]\\s*\\d+\\s*\\/\\s*\\d+|\\d+\\s*\\/\\s*\\d+|\\d+(?:\\.\\d+)?|半|兩|两|一)';
  const LEADING_QTY_RE = new RegExp(
    `^(${QTY_ATOM})(?:\\s*([-–—~～]|to|至|到)\\s*(${QTY_ATOM}))?`,
    'i'
  );

  // Detect pan dimension / temp lines so we never accidentally multiply "350°F" or "9-inch pan".
  const NON_SCALABLE_UNIT_RE = /^\s*(?:°|℉|℃|degrees?|度|inch(?:es)?|in\.|cm|mm|吋|公分|公釐|min(?:utes?)?|mins|hr(?:s)?|hours?|sec(?:onds?)?|分鐘|分钟|小時|小时|秒)\b/i;

  function parseLine(rawLine) {
    const original = rawLine;
    const trimmed = rawLine.trim();
    if (!trimmed) return { type: 'blank', raw: original };

    // Section headings (#, ##, trailing colon)
    if (/^#{1,3}\s+/.test(trimmed) || (/^[^0-9]+[:：]$/.test(trimmed) && trimmed.length <= 40)) {
      return { type: 'heading', raw: original, text: trimmed.replace(/^#{1,3}\s+/, '') };
    }

    // Strip optional bullet prefix
    const bulletMatch = /^([-*•·▪]|\d+[.)、])\s*/.exec(trimmed);
    const body = bulletMatch && !/^\d+[.)]\s*\d/.test(trimmed) && !(bulletMatch[1].match(/^\d/) && trimmed.length > bulletMatch[0].length && !/^\d+[.)]\s/.test(trimmed))
      ? trimmed.slice(bulletMatch[0].length)
      : trimmed;

    // Be careful: "2. 1 cup flour" vs "1.5 cups flour" -> only strip numbered list when dot/paren followed by space!
    const cleanBody = /^([-*•·▪])\s+/.test(trimmed)
      ? trimmed.replace(/^([-*•·▪])\s+/, '')
      : /^\d+[.)、]\s+(?=[A-Za-z\u3040-\u9fff0-9½⅓⅔¼¾⅛⅜⅝⅞])/.test(trimmed) && !/^\d+\s+\d+\/\d+/.test(trimmed)
        ? trimmed.replace(/^\d+[.)、]\s+/, '')
        : trimmed;

    // Normalize leading unicode fractions before matching
    const normalized = replaceUnicodeFracs(cleanBody).replace(/又/g, ' ');

    // Case A: Quantity at the start ("1 1/2 cups all-purpose flour", "200g butter", "半杯糖")
    const qMatch = LEADING_QTY_RE.exec(normalized);
    if (qMatch) {
      const q1 = parseNumberExpr(qMatch[1]);
      const rangeSep = qMatch[2] || '';
      const q2 = qMatch[3] ? parseNumberExpr(qMatch[3]) : null;
      const afterQty = normalized.slice(qMatch[0].length);
      if (Number.isFinite(q1) && !NON_SCALABLE_UNIT_RE.test(afterQty)) {
        // Also avoid turning "9x13" pan dimensions into scaled numbers
        if (!/^\s*[xX×]\s*\d/.test(afterQty)) {
          const uMatch = matchUnitPrefix(afterQty);
          const restText = (uMatch ? uMatch.rest : afterQty).replace(/^\s*(?:of\s+)?/i, '').trim();
          const density = matchDensity(restText);
          return {
            type: 'ingredient',
            raw: original,
            q1,
            q2: Number.isFinite(q2) ? q2 : null,
            rangeSep: rangeSep ? '–' : '',
            unit: uMatch ? uMatch.unit : null,
            rawUnitToken: uMatch ? uMatch.token : '',
            name: restText || (uMatch ? uMatch.token : ''),
            density
          };
        }
      }
    }

    // Case B: Chinese ingredient-first format ("低筋麵粉 200 克", "細砂糖 1又1/2 大匙", "雞蛋 2 顆")
    const cjkEndRe = new RegExp(`^([^\\d½⅓⅔¼¾⅛⅜⅝⅞]+?)\\s+(${QTY_ATOM})(?:\\s*([-–—~～]|至|到)\\s*(${QTY_ATOM}))?\\s*([^\\n]*)$`);
    const cMatch = cjkEndRe.exec(normalized);
    if (cMatch) {
      const namePart = cMatch[1].trim().replace(/[:：]$/, '');
      const q1 = parseNumberExpr(cMatch[2]);
      const rangeSep = cMatch[3] || '';
      const q2 = cMatch[4] ? parseNumberExpr(cMatch[4]) : null;
      const tail = cMatch[5] || '';
      if (Number.isFinite(q1) && !NON_SCALABLE_UNIT_RE.test(tail) && !/^(?:烤箱|烤溫|預熱|oven|bake|preheat)/i.test(namePart)) {
        const uMatch = matchUnitPrefix(tail);
        const note = (uMatch ? uMatch.rest : tail).trim();
        const fullName = note ? `${namePart} ${note}` : namePart;
        return {
          type: 'ingredient',
          raw: original,
          q1,
          q2: Number.isFinite(q2) ? q2 : null,
          rangeSep: rangeSep ? '–' : '',
          unit: uMatch ? uMatch.unit : null,
          rawUnitToken: uMatch ? uMatch.token : '',
          name: fullName,
          nameFirst: true,
          density: matchDensity(fullName)
        };
      }
    }

    return { type: 'note', raw: original, text: cleanBody };
  }

  function scaleParsedLine(parsed, scale, mode, cupMl, useFractions, lang) {
    if (parsed.type === 'blank' || parsed.type === 'heading') return parsed;
    if (parsed.type === 'note') {
      return { ...parsed, displayText: convertTemperaturesInLine(parsed.text, mode) };
    }
    const s1 = parsed.q1 * scale;
    const s2 = parsed.q2 !== null ? parsed.q2 * scale : null;
    const density = parsed.density;
    const c1 = convertValue(s1, parsed.unit, density, mode, cupMl, useFractions, lang, parsed.rawUnitToken);
    let qtyText = c1.text;
    let approx = c1.approx;
    let convertedByDensity = Boolean(c1.convertedByDensity);
    let unitText = c1.unitText;
    if (s2 !== null) {
      const c2 = convertValue(s2, parsed.unit, density, mode, cupMl, useFractions, lang, parsed.rawUnitToken);
      qtyText = `${c1.text}–${c2.text}`;
      unitText = c2.unitText;
      approx = approx || c2.approx;
      convertedByDensity = convertedByDensity || Boolean(c2.convertedByDensity);
    }
    return {
      ...parsed,
      scaledQ1: s1,
      scaledQ2: s2,
      qtyText,
      unitText,
      approx,
      convertedByDensity,
      displayLine: parsed.nameFirst
        ? `${parsed.name} ${approx ? '≈ ' : ''}${qtyText}${unitText ? ' ' + unitText : ''}`
        : `${approx ? '≈ ' : ''}${qtyText}${unitText ? ' ' + unitText : ''} ${parsed.name}`.trim()
    };
  }

  function scaleRecipe(text, opts = {}) {
    const scale = Number.isFinite(opts.scale) && opts.scale > 0 ? opts.scale : 1;
    const mode = opts.mode || 'original';
    const cupMl = opts.cupMl || 240;
    const useFractions = opts.useFractions !== false;
    const lang = opts.lang || 'en';
    const lines = String(text || '').replaceAll('\r\n', '\n').split('\n');
    return lines.map(line => scaleParsedLine(parseLine(line), scale, mode, cupMl, useFractions, lang));
  }

  // Convert single value in Quick Converter drawer
  function quickConvert(amount, fromUnitId, toUnitId, densityId, cupMl = 240) {
    const fromU = UNIT_BY_ID[fromUnitId];
    const toU = UNIT_BY_ID[toUnitId];
    if (!fromU || !toU || !Number.isFinite(amount) || amount < 0) return { ok: false, reason: 'invalid' };
    if (fromU.kind === toU.kind) {
      const val = (amount * fromU.toBase(cupMl)) / toU.toBase(cupMl);
      return { ok: true, value: val, approx: false };
    }
    const density = DENSITIES.find(d => d.id === densityId);
    if (!density) return { ok: false, reason: 'density' };
    if (fromU.kind === 'vol' && toU.kind === 'mass') {
      const ml = amount * fromU.toBase(cupMl);
      const grams = ml * density.gPerMl;
      return { ok: true, value: grams / toU.toBase(cupMl), approx: true };
    }
    if (fromU.kind === 'mass' && toU.kind === 'vol') {
      const grams = amount * fromU.toBase(cupMl);
      const ml = grams / density.gPerMl;
      return { ok: true, value: ml / toU.toBase(cupMl), approx: true };
    }
    return { ok: false, reason: 'incompatible' };
  }

  // Built-in sample recipes so the app is immediately interactive on first load.
  const PRESETS = [
    {
      id: 'pancakes',
      servings: 4,
      title: {
        en: 'Buttermilk Pancakes',
        'zh-TW': '蓬鬆鬆餅',
        'zh-CN': '松软松饼',
        ja: 'パンケーキ'
      },
      text: {
        en: [
          '# Batter',
          '1 1/2 cups all-purpose flour',
          '3 1/2 tsp baking powder',
          '1 tbsp granulated sugar',
          '1/2 tsp salt',
          '1 1/4 cups milk',
          '1 egg',
          '3 tbsp melted butter',
          '1 tbsp honey (for serving)',
          'Cook on griddle at 350°F until golden'
        ].join('\n'),
        'zh-TW': [
          '# 麵糊',
          '1 1/2 杯 低筋麵粉',
          '3 1/2 小匙 泡打粉',
          '1 大匙 細砂糖',
          '1/2 小匙 鹽',
          '1 1/4 杯 牛奶',
          '1 顆 雞蛋',
          '3 大匙 無鹽奶油（融化）',
          '1 大匙 蜂蜜（淋醬用）',
          '平底鍋小火 175°C 煎至兩面金黃'
        ].join('\n'),
        'zh-CN': [
          '# 面糊',
          '1 1/2 杯 低筋面粉',
          '3 1/2 小匙 泡打粉',
          '1 大匙 细砂糖',
          '1/2 小匙 盐',
          '1 1/4 杯 牛奶',
          '1 颗 鸡蛋',
          '3 大匙 无盐奶油（融化）',
          '1 大匙 蜂蜜（淋酱用）',
          '平底锅小火 175°C 煎至两面金黄'
        ].join('\n')
      }
    },
    {
      id: 'cookies',
      servings: 12,
      title: {
        en: 'Chocolate Chip Cookies',
        'zh-TW': '巧克力豆餅乾',
        'zh-CN': '巧克力豆饼干',
        ja: 'チョコチップクッキー'
      },
      text: {
        en: [
          '# Dough',
          '2 1/4 cups all-purpose flour',
          '1 tsp baking soda',
          '1/2 tsp kosher salt',
          '1 cup unsalted butter',
          '3/4 cup granulated sugar',
          '3/4 cup brown sugar',
          '2 eggs',
          '2 tsp vanilla extract',
          '2 cups chocolate chips',
          'Bake at 375°F for 10 min'
        ].join('\n'),
        'zh-TW': [
          '# 餅乾麵團',
          '2 1/4 杯 中筋麵粉',
          '1 小匙 小蘇打粉',
          '1/2 小匙 海鹽',
          '1 杯 無鹽奶油',
          '3/4 杯 細砂糖',
          '3/4 杯 黑糖',
          '2 顆 雞蛋',
          '2 小匙 香草精',
          '2 杯 巧克力豆',
          '烤箱預熱 190°C 烤 10 分鐘'
        ].join('\n'),
        'zh-CN': [
          '# 饼干面团',
          '2 1/4 杯 中筋面粉',
          '1 小匙 小苏打粉',
          '1/2 小匙 海盐',
          '1 杯 无盐奶油',
          '3/4 杯 细砂糖',
          '3/4 杯 红糖',
          '2 颗 鸡蛋',
          '2 小匙 香草精',
          '2 杯 巧克力豆',
          '烤箱预热 190°C 烤 10 分钟'
        ].join('\n')
      }
    },
    {
      id: 'noodles',
      servings: 2,
      title: {
        en: 'Garlic Soy Noodles',
        'zh-TW': '蒜香拌麵醬汁',
        'zh-CN': '蒜香拌面酱汁',
        ja: 'ガーリック醤油まぜそば'
      },
      text: {
        en: [
          '# Sauce',
          '3 tbsp soy sauce',
          '1 tbsp sesame oil',
          '1 tbsp rice vinegar',
          '1 1/2 tsp brown sugar',
          '1/2 tsp oyster sauce',
          '3 cloves garlic, minced',
          '1/4 tsp black pepper',
          '1 tbsp white sesame seeds',
          'Salt to taste'
        ].join('\n'),
        'zh-TW': [
          '# 醬汁',
          '3 大匙 醬油',
          '1 大匙 香油',
          '1 大匙 米醋',
          '1 1/2 小匙 黑糖',
          '1/2 小匙 蠔油',
          '3 瓣 大蒜（切末）',
          '1/4 小匙 黑胡椒',
          '1 大匙 白芝麻',
          '蔥花 適量'
        ].join('\n'),
        'zh-CN': [
          '# 酱汁',
          '3 大匙 酱油',
          '1 大匙 香油',
          '1 大匙 米醋',
          '1 1/2 小匙 红糖',
          '1/2 小匙 蚝油',
          '3 瓣 大蒜（切末）',
          '1/4 小匙 黑胡椒',
          '1 大匙 白芝麻',
          '葱花 适量'
        ].join('\n')
      }
    }
  ];

  return {
    CUP_STANDARDS,
    DENSITIES,
    UNITS,
    UNIT_BY_ID,
    PRESETS,
    matchDensity,
    parseNumberExpr,
    parseLine,
    scaleRecipe,
    quickConvert,
    formatNumber,
    formatDecimal,
    formatUnitLabel
  };
})();

if (typeof module !== 'undefined') module.exports = RecipeEngine;
