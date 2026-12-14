import net from 'net';
import tls from 'tls';
import zlib from 'zlib';

export const MEAL_SLOTS_5 = [
  'Breakfast',
  'Lunch',
  'Evening Snacks',
  'Dinner',
  'Additional Snacks'
];

export const INDIAN_STATES_REGIONS = [
  { id: 'Tamil Nadu', label: 'Tamil Nadu', cities: ['Chennai', 'Coimbatore', 'Madurai', 'Trichy', 'Salem'] },
  { id: 'Andhra Pradesh', label: 'Andhra Pradesh', cities: ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati'] },
  { id: 'Telangana', label: 'Telangana', cities: ['Hyderabad', 'Warangal', 'Secunderabad', 'Nizamabad'] },
  { id: 'Karnataka', label: 'Karnataka', cities: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'] },
  { id: 'Kerala', label: 'Kerala', cities: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur'] },
  { id: 'Maharashtra', label: 'Maharashtra', cities: ['Mumbai', 'Pune', 'Nagpur', 'Nashik'] },
  { id: 'Delhi / North India', label: 'Delhi / North India', cities: ['New Delhi', 'Gurugram', 'Noida', 'Chandigarh', 'Jaipur', 'Lucknow'] },
  { id: 'Gujarat', label: 'Gujarat', cities: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'] },
  { id: 'West Bengal', label: 'West Bengal', cities: ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur'] },
  { id: 'Other Indian State / General', label: 'Other / General India', cities: ['Bhubaneswar', 'Indore', 'Bhopal', 'Patna'] }
];

// Rich regional culinary intelligence: each region supplies Option A (Regional Cultural Diet prepared cleanly)
// and Option B (Fitness-Oriented Diet using local accessible ingredients), across Vegetarian / Eggetarian / Non-Veg / Vegan.
const REGIONAL_RECIPES = {
  'Tamil Nadu': {
    regional: {
      Breakfast: [
        {
          name: 'Steamed Idli with Protein-Boosted Toor Sambar & Roasted Gram Chutney',
          dietType: 'Vegetarian',
          allergens: [],
          budgetTier: 'Budget',
          portion: '3 idlis (180g) + 220ml thick vegetable sambar + 2 tbsp chutney',
          calories: 370, proteinG: 14, carbsG: 63, fatG: 6, fibreG: 7.5,
          ingredients: ['3 fermented rice-urad idlis', '40g toor dal cooked with drumsticks/carrot/brinjal', '20g roasted gram dal', 'curry leaves, mustard, 1 tsp gingelly oil'],
          steps: [
            'Prepare thin-skinned fermented idli batter and steam 3 medium idlis (avoid excess oil greasing).',
            'Simmer toor dal with drumstick, tomato, onion, sambar powder and tamarind for thick veg sambar.',
            'Grind roasted chana dal with green chilli and a small piece of coconut (skip heavy fried coconut chunks).',
            'Serve warm; pair with 2 boiled egg whites or 150ml curd if needing extra protein.'
          ]
        },
        {
          name: 'Ragi & Onion Uthappam with Egg White Scramble / Tomato Thokku',
          dietType: 'Eggetarian',
          allergens: ['eggs'],
          budgetTier: 'Budget',
          portion: '2 medium ragi uthappams + 2 egg whites',
          calories: 385, proteinG: 19, carbsG: 52, fatG: 10, fibreG: 7,
          ingredients: ['1/2 cup ragi flour + 1/2 cup leftover idli batter', '1 chopped onion, coriander', '2 egg whites', '1 tsp cold-pressed oil'],
          steps: [
            'Whisk ragi flour into fermented batter with chopped onion and coriander.',
            'Pour onto hot tawa using only a few drops of oil on medium heat.',
            'Scramble 2 egg whites lightly with pepper on the side for balanced morning amino acids.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Parboiled Matta/Ponni Rice with Keerai Kootu, Rasam & Grilled Chicken/Fish',
          dietType: 'Non-Vegetarian',
          allergens: [],
          budgetTier: 'Moderate',
          portion: '150g cooked rice + 150g keerai moong kootu + 150g pepper chicken',
          calories: 520, proteinG: 40, carbsG: 54, fatG: 14, fibreG: 7,
          ingredients: ['150g cooked ponni/hand-pounded rice', '1 cup spinach (keerai) + 30g moong dal', '150g chicken breast/thigh pan-grilled with black pepper & curry leaves', '1 cup tomato rasam'],
          steps: [
            'Pressure-cook moong dal with chopped spinach and cumin for fiber-rich Keerai Kootu.',
            'Marinate chicken pieces in turmeric, crushed pepper, ginger-garlic, and lemon juice for 15 mins.',
            'Pan-sear chicken in 1 tsp oil with curry leaves instead of deep-frying.',
            'Plate rice with 1 ladle kootu, chicken, and pepper rasam for gut comfort.'
          ]
        },
        {
          name: 'Curd-Toned Lemon Rice / Ponni Rice with Spinach Kootu & Soya/Paneer Roast',
          dietType: 'Vegetarian',
          allergens: ['dairy', 'soy'],
          budgetTier: 'Budget',
          portion: '150g cooked rice + 150g kootu + 100g spiced soya or paneer',
          calories: 480, proteinG: 26, carbsG: 62, fatG: 12, fibreG: 8.5,
          ingredients: ['150g cooked ponni rice', '150g spinach moong kootu', '45g hydrated soya chunks or 90g low-fat paneer', '100g curd'],
          steps: [
            'Boil soya chunks (or cube paneer), toss with turmeric, sambar masala, onion, and curry leaves in 1 tsp oil.',
            'Serve alongside spinach dal kootu and portioned rice with a small bowl of plain curd.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Karur-Style Pasi Paruppu / Kondakadalai Sundal & Neer Mor (Buttermilk)',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '150g boiled chana sundal + 250ml spiced neer mor',
          calories: 235, proteinG: 13.5, carbsG: 32, fatG: 5, fibreG: 8,
          ingredients: ['60g dry black chickpeas soaked & boiled', '1/2 tsp mustard, curry leaves, green chilli', '1 tbsp grated coconut', '250ml churned buttermilk with ginger'],
          steps: [
            'Soak and pressure-cook black chana until tender.',
            'Temper mustard and curry leaves in 1/2 tsp oil, toss chickpeas with lemon juice & coriander.',
            'Whisk 50g curd with 200ml cold water, grated ginger, asafoetida, and coriander for hydration.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Whole-Wheat Chapatis / Ragi Dosas with Vegetable Kurma & Boiled Egg Curry',
          dietType: 'Eggetarian',
          allergens: ['eggs', 'gluten'],
          budgetTier: 'Budget',
          portion: '2 thin chapatis/ragi dosas + 150g veg kurma + 2 boiled eggs',
          calories: 445, proteinG: 22, carbsG: 52, fatG: 15, fibreG: 7,
          ingredients: ['2 whole-wheat phulkas or 2 ragi dosas', 'mixed beans/carrot/peas', '2 boiled eggs', 'onion-tomato ginger masala'],
          steps: [
            'Simmer onion, tomato, fennel, and mixed vegetables lightly without heavy cashew cream.',
            'Halve 2 boiled eggs and fold into the light gravy for 2 minutes.',
            'Serve warm with 2 oil-free rotis or crispy ragi dosas.'
          ]
        },
        {
          name: '2 Ragi Dosas with Chickpea/Paneer Light Kurma & Cucumber Salad',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '2 ragi dosas + 160g paneer-veg kurma + cucumber slices',
          calories: 430, proteinG: 20, carbsG: 54, fatG: 14, fibreG: 8,
          ingredients: ['2 ragi dosas', '90g paneer cubes + carrot/beans', 'light coconut-fennel gravy (1 tsp oil)', '1 sliced cucumber'],
          steps: [
            'Blend toasted fennel, 2 tbsp grated coconut, and tomato for light gravy.',
            'Simmer diced veggies and paneer for 6 minutes.',
            'Pair with 2 crisp tawa ragi dosas and raw cucumber.'
          ]
        }
      ]
    },
    fitness: {
      Breakfast: [
        {
          name: 'High-Protein Idli Bowl + 3-Egg White / Paneer Podimas Scramble',
          dietType: 'Eggetarian',
          allergens: ['eggs'],
          budgetTier: 'Budget',
          portion: '2 idlis + 250ml sambar + 3 egg whites + 1 whole egg podimas',
          calories: 390, proteinG: 29, carbsG: 42, fatG: 10, fibreG: 5.5,
          ingredients: ['2 steamed idlis', '3 egg whites + 1 whole egg', 'chopped onion, green chilli, turmeric, pepper', '1 bowl hot dal sambar'],
          steps: [
            'Scramble eggs with turmeric, onion, and black pepper in 1 tsp oil until fluffy (Chettinad podimas style).',
            'Pair with 2 measured idlis dipped in high-dal sambar for slow-release workout energy.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Madras Grilled Pepper Chicken / Soya Chunks Bowl with Measured Rice & Curd',
          dietType: 'Non-Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Moderate',
          portion: '180g pepper chicken + 130g cooked rice + 150g curd + poriyal',
          calories: 530, proteinG: 46, carbsG: 48, fatG: 14, fibreG: 5,
          ingredients: ['180g skinless chicken breast/thigh', '1 tsp crushed black pepper & fennel', '130g cooked rice', '100g cabbage/beans poriyal + 150g curd'],
          steps: [
            'Sear marinated chicken in minimal oil with crushed pepper and curry leaves until cooked through.',
            'Measure rice portion cleanly so carbs match training output while keeping veggies & curd high.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Sprouted Green Gram Sundal + Roasted Peanuts / Whey Buttermilk',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '160g moong sprouts sundal + 250ml buttermilk or 150g curd',
          calories: 250, proteinG: 16, carbsG: 30, fatG: 6, fibreG: 8.5,
          ingredients: ['160g steamed green moong sprouts', 'mustard, curry leaves, lemon', '150g low-fat curd whisked with water'],
          steps: [
            'Steam sprouted green moong for 4 minutes so protein digests easily before/after workouts.',
            'Toss with lemon juice and pair with chilled buttermilk.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Phulkas with Prawn/Fish Tawa Fry OR Tawa Paneer & Palak Poriyal',
          dietType: 'Vegetarian',
          allergens: ['dairy', 'gluten'],
          budgetTier: 'Moderate',
          portion: '2 thin rotis + 140g tawa-seared paneer + palak poriyal',
          calories: 450, proteinG: 29, carbsG: 39, fatG: 18, fibreG: 7,
          ingredients: ['2 phulkas', '140g paneer cubed', '1 cup palak (spinach) lightly tempered', 'turmeric, chilli, coriander'],
          steps: [
            'Pan-sear spiced paneer cubes on non-stick tawa without deep frying.',
            'Quick-sauté spinach with garlic and cumin, then serve hot with 2 phulkas.'
          ]
        }
      ]
    }
  },

  'Andhra Pradesh': {
    regional: {
      Breakfast: [
        {
          name: 'Crispy Green Moong Pesarattu with Ginger Chutney (Less-Oil Upma Side)',
          dietType: 'Vegetarian',
          allergens: [],
          budgetTier: 'Budget',
          portion: '2 pesaratts + 2 tbsp ginger-tamarind chutney + 100g veg upma',
          calories: 395, proteinG: 17, carbsG: 56, fatG: 10, fibreG: 9,
          ingredients: ['100g soaked whole green moong', 'green chilli, ginger, cumin', '100g light vegetable semolina upma', '1 tsp oil'],
          steps: [
            'Grind soaked green moong dal with ginger and green chilli into a smooth protein-rich batter.',
            'Spread thin dosas on a hot tawa topped with finely chopped onions.',
            'Serve with tangy ginger chutney for digestion and a modest portion of veg upma.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Ragi Sangati / Hand-Pounded Rice with Gongura Pappu & Kodi Vepudu (Tawa)',
          dietType: 'Non-Vegetarian',
          allergens: [],
          budgetTier: 'Moderate',
          portion: '1 ragi sangati / 140g rice + 150g dal + 150g pan-roasted chicken',
          calories: 530, proteinG: 39, carbsG: 58, fatG: 14, fibreG: 8,
          ingredients: ['140g cooked rice or 1 ragi sangati ball', '150g gongura toor pappu', '150g Andhra-spiced chicken vepudu (tawa-roasted)', 'cucumber raita'],
          steps: [
            'Cook toor dal with sorrel (gongura) leaves and garlic without heavy ghee tempering.',
            'Roast spiced chicken pieces on a heavy pan using 1.5 tsp oil and curry leaves instead of deep frying.',
            'Serve with ragi sangati or measured rice and cucumber curd.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Boiled Black Chana / Palli (Peanut) Chat & Chilled Majjiga',
          dietType: 'Vegetarian',
          allergens: ['nuts', 'dairy'],
          budgetTier: 'Budget',
          portion: '150g boiled chana-onion chat + 250ml spiced majjiga (buttermilk)',
          calories: 245, proteinG: 13, carbsG: 30, fatG: 7, fibreG: 7.5,
          ingredients: ['120g boiled chana', '15g roasted peanuts', 'chopped onion, tomato, lemon', '250ml majjiga with ginger & mint'],
          steps: [
            'Toss boiled chana with chopped onion, tomato, coriander, chaat spice, and 1 tbsp roasted peanuts.',
            'Pair with salted ginger-mint buttermilk.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Jonna Rotte (Sorghum Rotis) with Gutti Vankaya Light / Egg Pulusu',
          dietType: 'Eggetarian',
          allergens: ['eggs'],
          budgetTier: 'Budget',
          portion: '2 jowar rotis + 2 boiled eggs in tomato-tamarind pulusu + greens',
          calories: 440, proteinG: 21, carbsG: 54, fatG: 14, fibreG: 8,
          ingredients: ['2 jowar/wheat chapatis', '2 boiled eggs', 'onion-tomato-tamarind masala', '1 cup palakura (spinach) fry'],
          steps: [
            'Simmer crushed onion, tomato, garlic, chilli powder, and thin tamarind extract for 8 minutes.',
            'Score and add boiled eggs so they absorb the tangy spices.',
            'Serve warm with 2 jowar or wheat rotis.'
          ]
        }
      ]
    },
    fitness: {
      Breakfast: [
        {
          name: 'Double-Moong Pesarattu (Zero Upma) + 3 Boiled Egg Whites / Paneer',
          dietType: 'Eggetarian',
          allergens: ['eggs'],
          budgetTier: 'Budget',
          portion: '2 large protein pesaratts + 3 egg whites (or 75g paneer)',
          calories: 375, proteinG: 28, carbsG: 38, fatG: 10, fibreG: 9,
          ingredients: ['120g soaked green moong', '3 boiled egg whites', 'onion & ginger chutney'],
          steps: [
            'Make thick crisp green moong pesaratts for slow-digesting complex carbs and plant protein.',
            'Pair directly with 3 spiced boiled egg whites or crumbled paneer.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Guntur-Style Air-Fry / Tawa Chicken Breast, Mudda Pappu & Brown Rice',
          dietType: 'Non-Vegetarian',
          allergens: [],
          budgetTier: 'Moderate',
          portion: '175g grilled chicken + 120g mudda pappu + 130g cooked rice',
          calories: 535, proteinG: 46, carbsG: 50, fatG: 13, fibreG: 6,
          ingredients: ['175g boneless chicken', '40g plain boiled toor dal', '130g rice', 'steamed beans/okra'],
          steps: [
            'Grill marinated chicken with Guntur chilli, garlic, and coriander powder using minimal oil.',
            'Serve alongside plain cooked toor dal and measured rice.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Roasted Chana Sattu / Soya Tikki & Majjiga',
          dietType: 'Vegetarian',
          allergens: ['dairy', 'soy'],
          budgetTier: 'Budget',
          portion: '100g pan-seared soya/paneer tikkis + 250ml buttermilk',
          calories: 240, proteinG: 20, carbsG: 22, fatG: 6, fibreG: 5,
          ingredients: ['40g soya chunks boiled & minced with spices', '250ml churned buttermilk'],
          steps: [
            'Grind boiled squeezed soya with ginger, green chilli, and 1 tbsp besan into 3 flat patties.',
            'Crisp on non-stick tawa in 1 tsp oil; drink cold buttermilk alongside.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Jonna Rotis + Paneer / Egg Bhurji + Cucumber Tomato Salad',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '2 jowar rotis + 130g paneer bhurji + fresh salad',
          calories: 460, proteinG: 26, carbsG: 45, fatG: 18, fibreG: 8.5,
          ingredients: ['2 jowar rotis', '130g crumbled paneer', 'tomato, capsicum, onion, turmeric'],
          steps: [
            'Sauté onion, capsicum, and tomato in 1 tsp oil, fold in crumbled paneer and coriander.',
            'Serve warm with 2 jowar rotis.'
          ]
        }
      ]
    }
  },

  Telangana: {
    regional: {
      Breakfast: [
        {
          name: 'Hyderabadi Pesarattu / Oats-Dalia Khichdi with Roasted Peanuts & Boiled Eggs',
          dietType: 'Eggetarian',
          allergens: ['eggs', 'nuts'],
          budgetTier: 'Budget',
          portion: '1.5 bowls savoury dalia/upma or 2 pesaratts + 2 eggs',
          calories: 400, proteinG: 21, carbsG: 49, fatG: 12, fibreG: 7,
          ingredients: ['60g cracked wheat (dalia) + 25g moong dal', '2 boiled eggs', 'curry leaves, cumin, peas'],
          steps: [
            'Pressure-cook cracked wheat, yellow moong dal, carrots, and peas for a wholesome morning khichdi.',
            'Top with coriander and serve alongside 2 peppered boiled eggs.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Jonna Rotte (2) + Telangana Toor Dal Palakura & Tawa Chicken / Paneer',
          dietType: 'Non-Vegetarian',
          allergens: [],
          budgetTier: 'Moderate',
          portion: '2 jonna rotis + 150g spinach dal + 150g pepper chicken',
          calories: 515, proteinG: 41, carbsG: 52, fatG: 14, fibreG: 9,
          ingredients: ['2 sorghum (jowar) rotis', '150g spinach toor dal', '150g low-oil chicken roast', 'onion-lemon salad'],
          steps: [
            'Knead jowar flour with hot water and pat thin rotis onto a hot griddle.',
            'Cook spinach dal cleanly with garlic tempering and pair with pan-roasted spiced chicken.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Kala Chana Sprouts Chaat & Irani-Style Unsweetened Green Tea / Roasted Makhana',
          dietType: 'Vegetarian',
          allergens: [],
          budgetTier: 'Budget',
          portion: '150g chana sprouts bowl + cucumber & mint',
          calories: 215, proteinG: 12.5, carbsG: 31, fatG: 4, fibreG: 8.5,
          ingredients: ['150g steamed black/green moong sprouts', 'lemon, coriander, chaat masala'],
          steps: [
            'Steam soaked sprouts for 5 minutes and toss with chopped tomato, onion, and lemon.',
            'Pair with unsweetened chai or black coffee for pre-workout alertness.'
          ]
        }
      ],
      Dinner: [
        {
          name: 'Baghara-Style Spiced Brown Rice (Light) with Grilled Chicken / Rajma & Raita',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '140g lightly spiced rice + 180g rajma/chole curry + 100g raita',
          calories: 445, proteinG: 19, carbsG: 66, fatG: 10, fibreG: 10,
          ingredients: ['140g cooked brown/sona masoori rice with bay leaf & mint', '180g kidney bean curry', '100g curd cucumber raita'],
          steps: [
            'Simmer rice with mint, coriander, and whole spices using only 1 tsp oil (Baghara aroma without heavy ghee).',
            'Pair with protein-rich rajma gravy and cooling cucumber raita.'
          ]
        }
      ]
    },
    fitness: {
      Breakfast: [
        {
          name: 'Hyderabadi Spiced Egg White Omelette (4 Whites + 1 Whole) & 2 Multigrain Toasts',
          dietType: 'Eggetarian',
          allergens: ['eggs', 'gluten'],
          budgetTier: 'Budget',
          portion: '5-egg omelette + 2 whole-wheat slices',
          calories: 375, proteinG: 30, carbsG: 31, fatG: 13, fibreG: 5,
          ingredients: ['4 egg whites + 1 whole egg', 'onion, green chilli, coriander', '2 multigrain bread slices'],
          steps: [
            'Beat eggs with chopped green chilli, onion, and coriander; cook in non-stick pan.',
            'Serve with toasted whole-grain bread and sliced tomato.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'High-Protein Hyderabadi Chicken / Paneer Haleem-Inspired Oats & Lentil Bowl',
          dietType: 'Non-Vegetarian',
          allergens: [],
          budgetTier: 'Moderate',
          portion: '180g shredded spiced chicken + 50g oats-dal base + 1 tbsp fried onion garnish',
          calories: 525, proteinG: 47, carbsG: 48, fatG: 14, fibreG: 7,
          ingredients: ['180g boiled/shredded chicken breast', '35g rolled oats + 30g chana/moong dal', 'garam masala, ginger, mint, lemon'],
          steps: [
            'Pressure-cook lentils and oats with ginger, pepper, and garam masala until velvety (healthy haleem base!).',
            'Fold in shredded chicken breast, mint, and lemon squeeze for massive protein + complex carbs.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Roasted Chana + 2 Boiled Eggs / 120g Tofu Pepper Toss',
          dietType: 'Vegetarian',
          allergens: ['soy'],
          budgetTier: 'Budget',
          portion: '120g pepper tofu + 30g roasted chana',
          calories: 255, proteinG: 21, carbsG: 20, fatG: 9, fibreG: 5,
          ingredients: ['120g firm tofu or paneer cubes', 'black pepper, capsicum, curry leaves', '30g roasted chana'],
          steps: [
            'Pan-toss tofu or paneer with crushed black pepper and curry leaves in 1 tsp oil.',
            'Have alongside crisp roasted chana for sustained evening satiety.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Jonna Rotis with Charminar-Style Grilled Fish/Chicken OR Soya Keema',
          dietType: 'Vegetarian',
          allergens: ['soy'],
          budgetTier: 'Budget',
          portion: '2 jowar rotis + 160g spiced soya keema + salad',
          calories: 440, proteinG: 31, carbsG: 50, fatG: 10, fibreG: 10,
          ingredients: ['2 jowar rotis', '50g dry soya granules', 'green peas, tomato, ginger-garlic, garam masala'],
          steps: [
            'Rehydrate soya granules, squeeze water, and simmer in onion-tomato ginger keema masala with peas.',
            'Serve hot with 2 sorghum rotis and sliced onion-lemon.'
          ]
        }
      ]
    }
  },

  Karnataka: {
    regional: {
      Breakfast: [
        {
          name: '2 Akki / Ragi Rotis or Set Dosa (2) with Sagu & Boiled Eggs',
          dietType: 'Eggetarian',
          allergens: ['eggs'],
          budgetTier: 'Budget',
          portion: '2 ragi/akki rotis + 150g veg sagu + 2 eggs',
          calories: 410, proteinG: 20, carbsG: 54, fatG: 12, fibreG: 8,
          ingredients: ['2 ragi/rice flatbreads with dill leaves', '150g light mixed-veg sagu', '2 boiled eggs'],
          steps: [
            'Pat ragi flour dough mixed with chopped onion, grated carrot, and dill leaves onto tawa.',
            'Pair with vegetable sagu (using light coconut-mint paste) and 2 boiled eggs.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Ragi Mudde (1 Ball) with High-Dal Bassaru & Palya + Curd',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '1 ragi mudde (220g) + 220ml dal-greens bassaru + 100g curd',
          calories: 455, proteinG: 18, carbsG: 75, fatG: 7.5, fibreG: 10.5,
          ingredients: ['75g ragi flour steamed into mudde', '45g boiled toor/moong dal + greens stock (bassaru)', 'grated coconut-pepper palya', '100g curd'],
          steps: [
            'Whisk ragi flour into boiling salted water without lumps until glossy; roll into smooth mudde.',
            'Serve with sprouted/green vegetable bassaru and fresh curd for calcium and iron.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Bengaluru Kadalekai (Boiled Groundnuts) / Sprouts Bhel & Majjige',
          dietType: 'Vegetarian',
          allergens: ['nuts', 'dairy'],
          budgetTier: 'Budget',
          portion: '120g boiled peanuts + puffed rice + buttermilk',
          calories: 245, proteinG: 11.5, carbsG: 26, fatG: 10.5, fibreG: 6,
          ingredients: ['80g boiled/steamed peanuts', '20g mandakki (puffed rice)', 'tomato, coriander, lemon', '250ml buttermilk'],
          steps: [
            'Mix boiled shelled peanuts with crisp puffed rice, chopped veggies, and lemon juice.',
            'Sip cool spiced buttermilk alongside.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Whole-Wheat Chapatis with Chicken / Paneer Green Masala & Salad',
          dietType: 'Non-Vegetarian',
          allergens: ['gluten'],
          budgetTier: 'Moderate',
          portion: '2 phulkas + 150g kori gassi/green coriander chicken + salad',
          calories: 465, proteinG: 36, carbsG: 43, fatG: 14, fibreG: 6,
          ingredients: ['2 phulka rotis', '150g chicken in coriander-mint-garlic green masala', 'cucumber & carrot slices'],
          steps: [
            'Blend fresh coriander, mint, green chilli, ginger, and garlic for a light green masala.',
            'Simmer chicken breast/thigh pieces gently for 12 mins; serve with 2 phulkas.'
          ]
        }
      ]
    },
    fitness: {
      Breakfast: [
        {
          name: 'High-Protein Ragi Dosa (2) Stuffed with Paneer/Egg Bhurji',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '2 ragi dosas + 100g crumbled paneer',
          calories: 410, proteinG: 24, carbsG: 44, fatG: 15, fibreG: 7,
          ingredients: ['2 crisp ragi-urad dosas', '100g sautéed low-fat paneer + capsicum'],
          steps: [
            'Spread thin ragi batter on hot tawa; fill with spicy crumbled paneer-capsicum bhurji.',
            'Fold and serve with mint chutney.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Measured Bisi Bele Bath (Millet/Rice + Double Dal) with Boondi-Free Raita & Chicken',
          dietType: 'Non-Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Moderate',
          portion: '250g millet bisi bele bath + 140g grilled chicken + curd',
          calories: 545, proteinG: 43, carbsG: 56, fatG: 14, fibreG: 9,
          ingredients: ['40g foxtail millet/rice + 40g toor dal', 'mixed veggies + BBB spice', '140g grilled chicken', '100g curd'],
          steps: [
            'Swap half the white rice with foxtail millet and double the toor dal for higher protein & fibre.',
            'Finish with 1 tsp ghee (not excess) and pair with grilled chicken.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Sprouted Horse Gram (Hurali) Soup & 2 Boiled Eggs',
          dietType: 'Eggetarian',
          allergens: ['eggs'],
          budgetTier: 'Budget',
          portion: '200ml spiced hurali saaru + 2 boiled eggs',
          calories: 255, proteinG: 19, carbsG: 22, fatG: 10, fibreG: 6,
          ingredients: ['40g cooked horse gram', 'pepper, cumin, garlic rasam', '2 boiled eggs'],
          steps: [
            'Simmer horse gram stock with garlic and black pepper.',
            'Serve warm alongside 2 boiled eggs.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Jowar/Wheat Chapatis with Boiled Chana-Palak Curry & Tofu',
          dietType: 'Vegetarian',
          allergens: ['gluten', 'soy'],
          budgetTier: 'Budget',
          portion: '2 rotis + 160g palak-tofu/paneer curry',
          calories: 435, proteinG: 25, carbsG: 51, fatG: 13, fibreG: 9,
          ingredients: ['2 chapatis', '100g tofu or paneer + spinach puree + 50g boiled chana'],
          steps: [
            'Puree blanched spinach with garlic and ginger, simmer paneer/tofu + chana for 6 mins.',
            'Serve hot with 2 thin rotis.'
          ]
        }
      ]
    }
  },

  Kerala: {
    regional: {
      Breakfast: [
        {
          name: 'Red Matta Puttu (Measured) with Kadala (Black Chickpea) Curry',
          dietType: 'Vegetarian',
          allergens: [],
          budgetTier: 'Budget',
          portion: '1.5 cups red rice puttu + 180g kadala curry',
          calories: 425, proteinG: 15, carbsG: 71, fatG: 8.5, fibreG: 10,
          ingredients: ['120g red matta puttu podi + 2 tbsp grated coconut', '60g dry black chickpeas cooked with shallots, coriander & light coconut milk'],
          steps: [
            'Steam red rice puttu in layers with measured fresh coconut.',
            'Cook soaked black chickpeas with roasted shallots, ginger, and thin second-press coconut milk.',
            'Keep gravy aromatic and light on oil.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Kerala Matta Rice with Beans Thoran, Parippu & Grilled Sardines/Mackerel (or Paneer)',
          dietType: 'Non-Vegetarian',
          allergens: ['fish'],
          budgetTier: 'Moderate',
          portion: '150g red rice + 120g beans thoran + 140g tawa-seared fish + rasam',
          calories: 505, proteinG: 34, carbsG: 55, fatG: 15, fibreG: 7.5,
          ingredients: ['150g Kerala matta boiled rice', '140g sardine/mackerel marinated with turmeric, chilli, vinegar & curry leaves', '100g green beans thoran'],
          steps: [
            'Pan-sear spiced fish steaks on banana leaf or non-stick pan in 1 tsp coconut oil instead of deep frying.',
            'Quick-stir chopped beans with crushed shallots, turmeric, and 1 tbsp coconut.',
            'Plate with measured red matta rice and light moru curry.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Steamed Cherupayar (Green Moong) Sundal & Unsweetened Black Sulaimani Tea',
          dietType: 'Vegetarian',
          allergens: [],
          budgetTier: 'Budget',
          portion: '150g green moong sundal + spiced lemon sulaimani',
          calories: 210, proteinG: 12.5, carbsG: 31, fatG: 3.5, fibreG: 8,
          ingredients: ['55g soaked green gram cooked', '1 tbsp coconut, curry leaves', 'cardamom-lemon sulaimani tea (no sugar)'],
          steps: [
            'Steam soaked cherupayar until soft yet firm.',
            'Toss lightly with coconut and serve with warm citrus sulaimani tea.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Soft Appams with Kerala Nadan Egg Roast (or Vegetable Stew with Soya)',
          dietType: 'Eggetarian',
          allergens: ['eggs'],
          budgetTier: 'Budget',
          portion: '2 appams + 2 eggs in tomato-onion nadan roast',
          calories: 435, proteinG: 20, carbsG: 53, fatG: 15, fibreG: 5,
          ingredients: ['2 fermented rice appams', '2 boiled eggs', '2 sliced onions sautéed in 1.5 tsp coconut oil + tomato + garam masala'],
          steps: [
            'Caramelize sliced onions slowly with curry leaves, ginger, and chilli before folding in tomato and halved eggs.',
            'Serve warm with 2 light lace-edged appams.'
          ]
        }
      ]
    },
    fitness: {
      Breakfast: [
        {
          name: '2 Egg-White Appams + Nadan Chicken/Egg Pepper Roast',
          dietType: 'Eggetarian',
          allergens: ['eggs'],
          budgetTier: 'Budget',
          portion: '2 appams + 3 egg whites + 1 whole egg roast',
          calories: 380, proteinG: 26, carbsG: 42, fatG: 11, fibreG: 4,
          ingredients: ['2 light appams', '3 boiled egg whites + 1 whole egg', 'onion-pepper masala'],
          steps: [
            'Prepare quick onion-tomato pepper roast in 1 tsp oil and coat sliced boiled eggs.',
            'Pair with 2 portioned appams.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Malabar Grilled Chicken/Fish Bowl with Matta Rice & Cucumber-Curd Kichadi',
          dietType: 'Non-Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Moderate',
          portion: '175g grilled chicken + 130g matta rice + 140g cucumber kichadi',
          calories: 525, proteinG: 45, carbsG: 47, fatG: 15, fibreG: 5.5,
          ingredients: ['175g chicken marinated in pepper, fennel & curd', '130g cooked red rice', '140g grated cucumber in yogurt'],
          steps: [
            'Tawa-grill marinated chicken with crushed pepper and shallots.',
            'Serve with red rice and probiotic cucumber kichadi.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Banana + Roasted Peanuts / Protein Shake with Spiced Buttermilk',
          dietType: 'Vegetarian',
          allergens: ['dairy', 'nuts'],
          budgetTier: 'Budget',
          portion: '1 small robusta banana + 150g curd/whey + 15g peanuts',
          calories: 255, proteinG: 15, carbsG: 32, fatG: 8, fibreG: 4,
          ingredients: ['1 small banana', '150g thick curd or 1/2 scoop whey', '15g roasted peanuts'],
          steps: [
            'Pair potassium-rich banana with a quick protein source 45–60 mins before training.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Chapatis with Light Coconut-Milk Chicken Stew / Soy-Vegetable Ishtu',
          dietType: 'Vegetarian',
          allergens: ['gluten', 'soy'],
          budgetTier: 'Budget',
          portion: '2 chapatis + 180g soya-potato-carrot light stew',
          calories: 430, proteinG: 25, carbsG: 56, fatG: 11, fibreG: 8,
          ingredients: ['2 whole-wheat chapatis', '45g boiled soya chunks', 'carrot, beans, green peas', '80ml thin coconut milk + whole spices'],
          steps: [
            'Simmer boiled soya chunks and vegetables with ginger, cloves, cardamom, and thin coconut milk.',
            'Serve hot with 2 thin chapatis.'
          ]
        }
      ]
    }
  },

  Maharashtra: {
    regional: {
      Breakfast: [
        {
          name: 'Kanda Poha with Roasted Peanuts, Green Peas & Matki Usal Side',
          dietType: 'Vegetarian',
          allergens: ['nuts'],
          budgetTier: 'Budget',
          portion: '1 bowl poha (200g) + 80g steamed matki sprouts usal',
          calories: 385, proteinG: 14, carbsG: 59, fatG: 10, fibreG: 7,
          ingredients: ['55g thick poha rinsed', '15g peanuts', '1/2 cup sprouted matki (moth beans)', 'onion, turmeric, curry leaves, lemon'],
          steps: [
            'Temper mustard, curry leaves, green chilli, onion, and peanuts in 1 tsp oil; fold in rinsed poha.',
            'Top with steamed sprouted matki for extra Maharashtrian protein & crunch.'
          ]
        }
      ],
      Lunch: [
        {
          name: '2 Jowar/Chapati Bhakris with Bharli Vangi (Light), Varan Bhaat & Grilled Chicken/Matki',
          dietType: 'Non-Vegetarian',
          allergens: ['gluten'],
          budgetTier: 'Moderate',
          portion: '2 bhakris/rotis + 100g varan dal + 150g Sukha Chicken/Paneer',
          calories: 515, proteinG: 37, carbsG: 56, fatG: 14, fibreG: 9,
          ingredients: ['2 jowar bhakris', '100g plain toor varan', '150g Kolhapuri/Malvani sukha chicken (pan-cooked, 1.5 tsp oil)', 'koshimbir salad'],
          steps: [
            'Simmer chicken in dry-roasted onion, coriander, and coconut-spice paste instead of excess oil.',
            'Serve alongside warm varan dal, cucumber-peanut koshimbir, and 2 jowar bhakris.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Dahi Pohe / Roasted Chana-Kurumura Bhel & Taak (Buttermilk)',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '150g protein sprouts bhel + 250ml jeera taak',
          calories: 225, proteinG: 12, carbsG: 34, fatG: 4.5, fibreG: 7.5,
          ingredients: ['100g moong/matki sprouts', '20g murmura', 'onion, tomato, lemon', '250ml buttermilk'],
          steps: [
            'Mix steamed matki sprouts with crisp murmura, tomato, coriander, and lemon (skip heavy sev).',
            'Drink refreshing cumin-mint taak.'
          ]
        }
      ],
      Dinner: [
        {
          name: 'Jowar Bhakri (2) with Besan Pithla, Lasun Thecha & Curd',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '2 bhakris + 180g pithla + 100g curd',
          calories: 455, proteinG: 20, carbsG: 67, fatG: 11, fibreG: 9.5,
          ingredients: ['2 jowar bhakris', '50g besan (gram flour)', 'onion, garlic, green chilli', '100g plain curd'],
          steps: [
            'Whisk besan into water smoothly without lumps; pour into tempered garlic-onion pan and simmer into Pithla.',
            'Serve hot with crisp jowar bhakri and curd for complete amino acid balance.'
          ]
        }
      ]
    },
    fitness: {
      Breakfast: [
        {
          name: 'Thalipeeth (Multigrain Protein Pancake) with Curd & 2 Boiled Eggs',
          dietType: 'Eggetarian',
          allergens: ['eggs', 'dairy'],
          budgetTier: 'Budget',
          portion: '2 multigrain thalipeeth + 100g dahi + 2 boiled eggs',
          calories: 410, proteinG: 24, carbsG: 46, fatG: 14, fibreG: 8,
          ingredients: ['60g bhajani/jowar-besan mix', 'grated bottle gourd/onion, coriander', '100g dahi', '2 boiled eggs'],
          steps: [
            'Mix jowar and besan flours with grated lauki, spices, and coriander; pat onto hot tawa.',
            'Serve hot with probiotic curd and 2 boiled eggs.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Bombay/Pune Style Tawa Chicken / Soya-Matki Bowl with Brown Rice & Koshimbir',
          dietType: 'Non-Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Moderate',
          portion: '175g tawa chicken + 140g rice + 150g koshimbir',
          calories: 525, proteinG: 44, carbsG: 49, fatG: 14, fibreG: 6,
          ingredients: ['175g spiced chicken breast', '140g cooked rice', 'cucumber-tomato-dahi koshimbir'],
          steps: [
            'Marinate chicken in Malvani spices, lemon, and ginger-garlic; pan-grill cleanly.',
            'Serve with cucumber-dahi koshimbir and measured steamed rice.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Matki Sprouts Usal Bowl + Roasted Chana',
          dietType: 'Vegetarian',
          allergens: [],
          budgetTier: 'Budget',
          portion: '160g matki usal + 25g roasted chana',
          calories: 245, proteinG: 15, carbsG: 35, fatG: 4.5, fibreG: 9,
          ingredients: ['150g cooked moth beans', 'garlic-onion light gravy', '25g roasted chana'],
          steps: [
            'Simmer soaked matki with light turmeric-garlic masala (skip oily farsan topping).',
            'Pair with roasted chana for high plant protein.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Phulkas with Masoor Amti + Tawa Paneer / Egg Masala',
          dietType: 'Vegetarian',
          allergens: ['dairy', 'gluten'],
          budgetTier: 'Budget',
          portion: '2 phulkas + 130g paneer masala + 120ml masoor amti',
          calories: 465, proteinG: 28, carbsG: 48, fatG: 17, fibreG: 8,
          ingredients: ['2 whole-wheat phulkas', '120g low-fat paneer', '100ml black masoor dal amti'],
          steps: [
            'Prepare quick masoor dal amti with kokum and goda masala alongside pan-tossed spiced paneer.',
            'Serve warm with 2 phulkas.'
          ]
        }
      ]
    }
  },

  'Delhi / North India': {
    regional: {
      Breakfast: [
        {
          name: '2 Paneer-Stuffed Moong Dal Chillas with Mint Chutney & Curd',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '2 chillas + 70g paneer stuffing + 100g curd',
          calories: 410, proteinG: 26, carbsG: 41, fatG: 15, fibreG: 7.5,
          ingredients: ['80g soaked yellow moong dal', '70g crumbled paneer with coriander & chaat masala', '100g plain dahi'],
          steps: [
            'Grind soaked moong dal with ginger and green chilli into pancake batter.',
            'Spread thin savoury crepes on non-stick tawa, fill with spiced paneer, fold, and serve with green chutney.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'Homestyle Rajma / Chole Masala with Jeera Rice, Boondi-Free Raita & Salad',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '200g rajma masala + 140g jeera rice + 100g cucumber raita',
          calories: 485, proteinG: 20, carbsG: 73, fatG: 11, fibreG: 12,
          ingredients: ['70g dry rajma soaked & pressure cooked', 'onion-tomato ginger masala (1 tsp oil)', '140g cooked basmati rice', '100g cucumber raita'],
          steps: [
            'Cook rajma in pure tomato-onion ginger puree with minimal oil (no cream or butter overload).',
            'Pair with measured jeera rice, onion-cucumber salad, and curd raita.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Chana Sattu Drink / Roasted Makhana & Sprouts Chaat',
          dietType: 'Vegetarian',
          allergens: [],
          budgetTier: 'Budget',
          portion: '30g roasted makhana + 40g sattu cooler (or 120g kala chana)',
          calories: 230, proteinG: 13, carbsG: 34, fatG: 4, fibreG: 6,
          ingredients: ['30g dry-roasted fox nuts (makhana)', '40g chana sattu whisked in cold water + lemon + cumin'],
          steps: [
            'Dry-roast makhana with a pinch of rock salt and pepper until crunchy.',
            'Whisk sattu into cold water with cumin and lemon for fast digestible protein.'
          ]
        }
      ],
      Dinner: [
        {
          name: '2 Multigrain Phulkas with Tandoori Chicken / Palak Paneer & Kachumber Salad',
          dietType: 'Non-Vegetarian',
          allergens: ['dairy', 'gluten'],
          budgetTier: 'Moderate',
          portion: '2 phulkas + 160g tandoori/tawa chicken + 1 cup salad',
          calories: 465, proteinG: 41, carbsG: 42, fatG: 14, fibreG: 7,
          ingredients: ['2 rotis', '160g curd-marinated chicken breast', 'kachumber salad (onion, tomato, cucumber, lemon)'],
          steps: [
            'Marinate chicken in thick hung curd, ginger-garlic, tandoori masala, and lemon.',
            'Roast cleanly on tawa/grill/air-fryer and pair with fresh kachumber & 2 rotis.'
          ]
        }
      ]
    },
    fitness: {
      Breakfast: [
        {
          name: 'Masala Egg White Omelette / Tofu Scramble with 2 Besan Chillas',
          dietType: 'Eggetarian',
          allergens: ['eggs'],
          budgetTier: 'Budget',
          portion: '4 egg whites + 1 whole egg + 2 light besan chillas',
          calories: 385, proteinG: 31, carbsG: 32, fatG: 14, fibreG: 6,
          ingredients: ['4 egg whites + 1 whole egg', '50g besan with spinach/onion', 'mint chutney'],
          steps: [
            'Cook 2 light spinach besan chillas alongside a fluffy masala egg scramble in 1 tsp oil.'
          ]
        }
      ],
      Lunch: [
        {
          name: 'North Indian Tawa Chicken Tikka / Paneer Tikka, Dal Tadka & 2 Phulkas',
          dietType: 'Vegetarian',
          allergens: ['dairy', 'gluten'],
          budgetTier: 'Moderate',
          portion: '150g tawa paneer tikka + 120g yellow dal + 2 phulkas',
          calories: 530, proteinG: 34, carbsG: 50, fatG: 20, fibreG: 8,
          ingredients: ['150g low-fat paneer cubes marinated in curd & spices', '120g thick moong-masoor dal', '2 rotis'],
          steps: [
            'Char marinated paneer & capsicum on a hot tawa.',
            'Serve with protein-dense moong dal and 2 phulkas.'
          ]
        }
      ],
      'Evening Snacks': [
        {
          name: 'Boiled Kala Chana & Paneer Cube Chaat + Spiced Chaas',
          dietType: 'Vegetarian',
          allergens: ['dairy'],
          budgetTier: 'Budget',
          portion: '100g boiled chana + 50g paneer + 250ml chaas',
          calories: 255, proteinG: 18, carbsG: 23, fatG: 9.5, fibreG: 6,
          ingredients: ['100g boiled black chana', '50g fresh paneer cubes', '250ml buttermilk'],
          steps: [
            'Toss boiled black chana and diced paneer with roasted cumin, lemon, and coriander.'
          ]
        }
      ],
      Dinner: [
        {
          name: 'High-Protein Soya-Keema Matar / Grilled Chicken with 2 Rotis & Raita',
          dietType: 'Vegetarian',
          allergens: ['soy', 'dairy', 'gluten'],
          budgetTier: 'Budget',
          portion: '170g soya keema matar + 2 rotis + 100g raita',
          calories: 445, proteinG: 32, carbsG: 52, fatG: 10, fibreG: 10,
          ingredients: ['50g dry soya granules', 'green peas', 'tomato-ginger masala', '2 thin chapatis'],
          steps: [
            'Boil and squeeze soya granules, cook with peas and aromatic spices for high-protein low-fat dinner.'
          ]
        }
      ]
    }
  }
};

// Fallback mapper for other Indian states & General
function resolveCuisineRegion(state = '') {
  const lower = String(state || '').toLowerCase();
  if (lower.includes('tamil') || lower.includes('chennai') || lower.includes('coimbatore') || lower.includes('madurai')) return 'Tamil Nadu';
  if (lower.includes('andhra') || lower.includes('vijayawada') || lower.includes('visakhapatnam') || lower.includes('tirupati')) return 'Andhra Pradesh';
  if (lower.includes('telangana') || lower.includes('hyderabad') || lower.includes('warangal')) return 'Telangana';
  if (lower.includes('karnataka') || lower.includes('bengaluru') || lower.includes('bangalore') || lower.includes('mysuru')) return 'Karnataka';
  if (lower.includes('kerala') || lower.includes('kochi') || lower.includes('trivandrum')) return 'Kerala';
  if (lower.includes('maharashtra') || lower.includes('mumbai') || lower.includes('pune') || lower.includes('nagpur')) return 'Maharashtra';
  if (lower.includes('gujarat') || lower.includes('bengal') || lower.includes('delhi') || lower.includes('punjab') || lower.includes('haryana') || lower.includes('uttar') || lower.includes('rajasthan') || lower.includes('bihar') || lower.includes('north') || lower.includes('odisha') || lower.includes('india')) {
    return 'Delhi / North India';
  }
  return 'Delhi / North India';
}

function isMealDietCompatible(itemDiet = 'Vegetarian', pref = 'Balanced', allergies = []) {
  const d = String(itemDiet || '').toLowerCase();
  const p = String(pref || 'Balanced').toLowerCase();
  const itemAllergens = (allergies || []).map(a => String(a).toLowerCase());
  // Never mismatch explicit dietary rules
  if (p === 'vegan' && d !== 'vegan' && d !== 'vegetarian') return false;
  if (p === 'vegetarian' && (d === 'non-vegetarian' || d === 'eggetarian')) return false;
  if (p === 'eggetarian' && d === 'non-vegetarian') return false;
  return true;
}

/**
 * Computes Activity- & Workout-Aware Daily Nutrition Targets without naively subtracting workout burn.
 */
export function computeActivityAwareNutritionTargets({
  profile = {},
  metrics = {},
  todaySessions = [],
  todayActivity = null,
  recent7Sessions = []
} = {}) {
  const baseCal = Number(metrics?.recommended?.calories || 2000);
  const baseProtein = Number(metrics?.recommended?.proteinG || 110);
  const baseCarbs = Number(metrics?.recommended?.carbsG || 220);
  const baseFat = Number(metrics?.recommended?.fatG || 65);
  const weightKg = Number(profile?.currentWeightKg || 70);
  const goal = String(profile?.primaryGoal || 'General fitness').toLowerCase();

  const todayWorkoutCal = Math.round(
    (todaySessions || []).reduce((s, w) => s + Number(w.estimatedCalories ?? w.estimated_calories ?? 0), 0)
  );
  const todayWorkoutMin = Math.round(
    (todaySessions || []).reduce((s, w) => s + Number(w.activeDurationSec ?? w.active_duration_sec ?? w.durationSec ?? w.duration_sec ?? 0), 0) / 60
  );
  const todaySteps = Number(todayActivity?.steps || 0);
  const walkingCal = Math.round(Number(todayActivity?.caloriesEst ?? todayActivity?.calories_est ?? 0));
  const activeExtraCal = todayWorkoutCal + walkingCal;

  // TDEE already reflects baseline weekly training; only adjust intelligently when today diverges meaningfully
  let energyAdjustment = 0;
  let proteinAdjustment = 0;
  let activityDayType = 'Normal Activity Day';
  let explanation = 'Your baseline calorie & protein targets already reflect your weekly activity profile.';

  const isIntenseDay = activeExtraCal >= 250 || todayWorkoutMin >= 35 || todaySteps >= 11000;
  const isLowDay = activeExtraCal < 60 && todayWorkoutMin === 0 && todaySteps > 0 && todaySteps < 4000;

  if (isIntenseDay) {
    // Recovery glycogen & amino buffer (~50% of measured extra burn so deficit/surplus goal stays intact)
    const bufferRatio = goal.includes('loss') ? 0.35 : 0.55;
    energyAdjustment = Math.min(450, Math.round(activeExtraCal * bufferRatio));
    proteinAdjustment = Math.min(18, Math.max(8, Math.round(weightKg * 0.14)));
    activityDayType = 'Intense Training Day';
    explanation = `Detected ${todayWorkoutMin} min training (~${todayWorkoutCal} kcal) and ${todaySteps.toLocaleString()} steps (~${walkingCal} kcal). Added +${energyAdjustment} kcal (mostly carbs + ${proteinAdjustment}g recovery protein) instead of naively deducting full exercise burn.`;
  } else if (isLowDay) {
    activityDayType = 'Low-Activity / Rest Day';
    energyAdjustment = goal.includes('loss') ? -75 : 0;
    proteinAdjustment = 0;
    explanation = `Lower step count today (${todaySteps.toLocaleString()} steps) with no logged training. Maintaining full protein (${baseProtein}g) for muscle preservation while avoiding unnecessary surplus.`;
  } else if ((todaySessions || []).length > 0 || todaySteps > 0) {
    activityDayType = 'Active Workout Day';
    energyAdjustment = Math.min(200, Math.round(activeExtraCal * 0.3));
    proteinAdjustment = 5;
    explanation = `Logged ${todayWorkoutMin} min workout (${todayWorkoutCal} kcal) & ${todaySteps.toLocaleString()} steps. Added gentle +${energyAdjustment} kcal recovery support.`;
  }

  const safeMinCal = String(profile?.sex || '').toLowerCase() === 'female' ? 1200 : 1500;
  const adjustedCalories = Math.max(safeMinCal, Math.round(baseCal + energyAdjustment));
  const adjustedProteinG = Math.round(baseProtein + proteinAdjustment);
  const adjustedCarbsG = Math.max(80, Math.round(baseCarbs + Math.max(0, (energyAdjustment - proteinAdjustment * 4) / 4)));
  const adjustedFatG = baseFat;

  const weeklyWorkoutBurn = Math.round(
    (recent7Sessions || []).reduce((s, w) => s + Number(w.estimatedCalories ?? w.estimated_calories ?? 0), 0)
  );
  const weeklyWorkoutCount = (recent7Sessions || []).filter(w => w.status === 'completed' || Number(w.total_reps || w.totalReps || 0) > 0).length;

  return {
    baseCalories: baseCal,
    baseProteinG: baseProtein,
    calories: adjustedCalories,
    proteinG: adjustedProteinG,
    carbsG: adjustedCarbsG,
    fatG: adjustedFatG,
    fibreG: Math.max(25, Math.round((adjustedCalories / 1000) * 14)),
    hydrationMl: Number(metrics?.recommended?.hydrationMl || 2500) + (isIntenseDay ? 400 : 0),
    todayWorkoutCalories: todayWorkoutCal,
    todayWorkoutMinutes: todayWorkoutMin,
    todaySteps,
    walkingCalories: walkingCal,
    activityDayType,
    energyAdjustment,
    explanation,
    weeklyWorkoutCount,
    weeklyWorkoutBurn
  };
}

/**
 * Generates full personalized Regional / Living-Situation / Fitness-Oriented Diet Plan.
 */
export function generateRegionalDietPlan({
  profile = {},
  dietProfile = {},
  adjustedTargets = {},
  pgMenu = null
} = {}) {
  const livingSituation = dietProfile.livingSituation || 'home'; // 'pg' | 'rented' | 'home'
  const dietMode = dietProfile.dietMode || 'regional'; // 'regional' | 'fitness'
  const regionKey = resolveCuisineRegion(dietProfile.state || dietProfile.city || 'India');
  const regionCatalog = REGIONAL_RECIPES[regionKey] || REGIONAL_RECIPES['Delhi / North India'];
  const userDietPref = profile.dietaryPreference || 'Balanced';
  const allergies = Array.isArray(profile.allergies) ? profile.allergies : [];
  const cookingSetup = dietProfile.cookingSetup || (livingSituation === 'rented' ? 'Induction / Kettle' : 'Full kitchen');

  const calTarget = Number(adjustedTargets.calories || 2000);
  const slots = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'];

  // Pick mode A (Regional Cultural Diet) or B (Fitness-Oriented Diet)
  const chosenModeKey = livingSituation === 'pg' ? 'regional' : (dietMode === 'fitness' ? 'fitness' : 'regional');
  const modeCatalog = regionCatalog[chosenModeKey] || regionCatalog.regional;

  // Build meals for BOTH A and B when livingSituation is rented or home so user can inspect or toggle seamlessly
  const buildPlanForMode = (catalogObj, modeLabel) => {
    const rawMeals = slots.map((slot) => {
      const candidates = (catalogObj[slot] || []).filter(m =>
        isMealDietCompatible(m.dietType, userDietPref, allergies) &&
        !(m.allergens || []).some(a => allergies.map(x => String(x).toLowerCase()).includes(String(a).toLowerCase()))
      );
      const fallback = (catalogObj[slot] || [])[0] || REGIONAL_RECIPES['Delhi / North India'].regional[slot][0];
      const pick = candidates[0] || fallback;
      const adaptedSteps = [...(pick.steps || [])];
      if (livingSituation === 'rented' && cookingSetup.toLowerCase().includes('kettle')) {
        adaptedSteps.push('Rented-room tip: Keep prep single-pot/induction-friendly and store washed greens/eggs/curd in a mini-fridge.');
      }
      return {
        mealType: slot,
        modeLabel,
        ...pick,
        steps: adaptedSteps
      };
    });

    const rawCal = rawMeals.reduce((s, m) => s + Number(m.calories || 0), 0) || 1;
    const scale = Math.min(1.4, Math.max(0.75, calTarget / rawCal));
    const roundedScale = Math.round(scale * 4) / 4; // 0.25 step scaling

    const scaledMeals = rawMeals.map((m) => ({
      ...m,
      portionMultiplier: roundedScale,
      scaledCalories: Math.round(m.calories * roundedScale),
      scaledProteinG: Math.round(m.proteinG * roundedScale * 10) / 10,
      scaledCarbsG: Math.round(m.carbsG * roundedScale * 10) / 10,
      scaledFatG: Math.round(m.fatG * roundedScale * 10) / 10,
      scaledFibreG: Math.round((m.fibreG || 5) * roundedScale * 10) / 10
    }));

    const totals = scaledMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.scaledCalories,
        proteinG: Math.round((acc.proteinG + m.scaledProteinG) * 10) / 10,
        carbsG: Math.round((acc.carbsG + m.scaledCarbsG) * 10) / 10,
        fatG: Math.round((acc.fatG + m.scaledFatG) * 10) / 10,
        fibreG: Math.round((acc.fibreG + m.scaledFibreG) * 10) / 10
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
    );

    return { modeLabel, meals: scaledMeals, totals };
  };

  const primaryPlan = buildPlanForMode(modeCatalog, chosenModeKey === 'fitness' ? 'Fitness-Oriented Diet' : 'Regional Cultural Diet');
  const alternatePlan = livingSituation !== 'pg'
    ? buildPlanForMode(
        chosenModeKey === 'fitness' ? regionCatalog.regional : regionCatalog.fitness,
        chosenModeKey === 'fitness' ? 'Regional Cultural Diet' : 'Fitness-Oriented Diet'
      )
    : null;

  // Living-Situation Intelligence: Extra Grocery / PG Room Survival Kit + Pre/Post Workout Timing
  const affordableProteinKit = buildLivingSituationAdditions({
    livingSituation,
    dietPref: userDietPref,
    regionKey,
    allergies,
    pgAnalysis: pgMenu?.analysis || null
  });

  const workoutTimingTips = buildWorkoutNutritionTiming(profile, adjustedTargets, regionKey);

  return {
    regionMatched: regionKey,
    locationLabel: [dietProfile.area, dietProfile.city, dietProfile.state, dietProfile.country].filter(Boolean).join(', ') || regionKey,
    livingSituation,
    dietMode: chosenModeKey,
    cookingSetup,
    dietaryPreference: userDietPref,
    adjustedTargets,
    activePlan: primaryPlan,
    alternatePlan,
    pgMenuSummary: pgMenu ? { id: pgMenu.id, title: pgMenu.title, analysis: pgMenu.analysis, parsedMenu: pgMenu.parsedMenu } : null,
    affordableProteinKit,
    workoutTimingTips,
    disclaimer: 'All calorie & macro values use standard regional recipe estimates. Consult a physician or registered dietitian for clinical conditions.'
  };
}

function buildLivingSituationAdditions({ livingSituation, dietPref, regionKey, allergies, pgAnalysis }) {
  const isVeg = String(dietPref).toLowerCase().includes('veg') && !String(dietPref).toLowerCase().includes('non');
  const noDairy = allergies.map(a => a.toLowerCase()).includes('dairy');
  const noNuts = allergies.map(a => a.toLowerCase()).includes('nuts');

  const pgRoomItems = [
    { item: 'Roasted Chana & Chana Sattu', approxCost: '₹70–90 / 500g', benefit: 'No cooking needed; 20g protein per 100g, mixes in water or buttermilk.' },
    !noDairy && { item: 'Curd / Buttermilk (Chaas) Sachets or Cup', approxCost: '₹20–35 / day', benefit: 'Gut probiotics + easy protein paired with PG rice or rotis.' },
    (!isVeg || String(dietPref).toLowerCase() === 'eggetarian') && { item: 'Eggs + Electric Kettle / Egg Boiler', approxCost: '₹7–8 / egg', benefit: 'Reliable 6g bioavailable protein per egg inside any hostel/PG room.' },
    !noDairy && { item: 'Fresh Paneer Cubes / Low-Fat Milk', approxCost: '₹85 / 200g', benefit: 'Quick protein booster when PG curry gravy is mostly watery.' },
    !noNuts && { item: 'Sprouted Moong Box & Peanuts', approxCost: '₹40 / week', benefit: 'High fibre + plant protein for 5 PM hostel hunger without ordering samosas.' }
  ].filter(Boolean);

  if (livingSituation === 'pg') {
    return {
      title: 'PG / Hostel Smart Room Pantry & Add-Ons',
      items: pgRoomItems,
      pgHighlights: pgAnalysis || null
    };
  }

  return {
    title: `${regionKey} Weekly Kitchen Grocery Basket (${livingSituation === 'rented' ? 'Minimal-Prep Setup' : 'Home Kitchen'})`,
    items: [
      { item: `${regionKey} Grain Base (Ragi / Jowar / Matta or Ponni Rice / Whole Wheat)`, approxCost: 'Budget Staple', benefit: 'Low-GI sustained energy for daily training.' },
      { item: 'Toor Dal, Green Moong, Black Chana & Rajma', approxCost: 'Budget Protein', benefit: 'Foundational daily dal/sambar/sundal fibre + plant amino acids.' },
      ...pgRoomItems.slice(0, 3)
    ]
  };
}

function buildWorkoutNutritionTiming(profile, adjustedTargets, regionKey) {
  const goal = String(profile?.primaryGoal || 'General fitness').toLowerCase();
  const workoutMin = adjustedTargets?.todayWorkoutMinutes || 0;
  return {
    preWorkout: workoutMin > 0 || true
      ? `30–60 min pre-workout: 1 medium banana OR 2 steamed idlis / roasted poha (avoid heavy fried snacks right before squats/cardio).`
      : '',
    postWorkout: goal.includes('loss')
      ? `Within 45–90 min post-workout: Prioritize lean regional protein (20–30g from eggs, grilled chicken/fish, paneer, soya sundal, or thick curd) paired with vegetables & moderate rice/roti.`
      : `Within 45–90 min post-workout: Combine 25–35g regional protein (eggs/chicken/paneer/sprouts) with complex carbs (${regionKey} rice/roti/ragi) to replenish muscle glycogen.`
  };
}

/**
 * Extracts text from uploaded PDF buffer safely without external packages (reads uncompressed / compressed streams).
 */
export function extractTextFromPdfBase64(base64Str = '') {
  try {
    const clean = String(base64Str).replace(/^data:[^;]+;base64,/, '');
    const buf = Buffer.from(clean, 'base64');
    const raw = buf.toString('latin1');
    const chunks = [];

    // Try inflating FlateDecode streams if present
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match;
    while ((match = streamRegex.exec(raw)) !== null) {
      const streamData = Buffer.from(match[1], 'latin1');
      try {
        const inflated = zlib.inflateSync(streamData).toString('utf8');
        chunks.push(inflated);
      } catch {
        chunks.push(streamData.toString('utf8'));
      }
    }

    const corpus = chunks.length > 0 ? chunks.join('\n') : raw;
    // Extract PDF text literals inside (...)
    const textPieces = [];
    const literalRegex = /\(([^()]{2,200})\)/g;
    let m2;
    while ((m2 = literalRegex.exec(corpus)) !== null) {
      const cleaned = m2[1].replace(/\\[nrt]/g, ' ').replace(/[^\x20-\x7E]/g, ' ').trim();
      if (cleaned && /[a-zA-Z]{2,}/.test(cleaned)) {
        textPieces.push(cleaned);
      }
    }
    return textPieces.join(' ').replace(/\s+/g, ' ').trim();
  } catch {
    return '';
  }
}

const PG_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * Parses and analyses a weekly PG/Hostel menu from text, structured days, PDF, or Vision Image.
 */
export async function parseAndAnalyzePgMenu({
  title = 'My PG Weekly Menu',
  sourceType = 'manual', // 'manual' | 'image' | 'pdf'
  menuText = '',
  structuredDays = null,
  fileDataUrl = '',
  profile = {},
  dietProfile = {},
  adjustedTargets = {}
} = {}) {
  let extractedText = String(menuText || '').trim();
  let parsedDays = Array.isArray(structuredDays) && structuredDays.length > 0 ? structuredDays : null;
  let extractionMethod = 'rule_parser';
  let extractionNotice = '';

  const openAiKey = process.env.OPENAI_API_KEY;

  // PDF text extraction attempt
  if (!parsedDays && sourceType === 'pdf' && fileDataUrl && !extractedText) {
    extractedText = extractTextFromPdfBase64(fileDataUrl);
    if (!extractedText) {
      extractionNotice = 'PDF uses scanned images or custom font encoding. Please review/type the meal items below so our analysis stays 100% accurate.';
    }
  }

  // Image / PDF / Unstructured Text Vision/AI Parsing via OpenAI when key exists
  if (!parsedDays && openAiKey && (fileDataUrl?.startsWith('data:image/') || extractedText.length >= 15)) {
    try {
      const prompt = `Extract a 7-day PG/Hostel menu into strict JSON: {"days":[{"day":"Monday","breakfast":"...","lunch":"...","snacks":"...","dinner":"..."}]}. Only report foods actually present in the provided input; never invent dishes. Fill missing slots with "".`;
      const messagesContent = [{ type: 'text', text: extractedText ? `${prompt}\nMenu Text:\n${extractedText}` : prompt }];
      if (fileDataUrl?.startsWith('data:image/')) {
        messagesContent.push({ type: 'image_url', image_url: { url: fileDataUrl } });
      }
      const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openAiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: messagesContent }],
          temperature: 0.2,
          max_tokens: 900
        })
      });
      if (aiRes.ok) {
        const json = await aiRes.json();
        const parsed = JSON.parse(json.choices?.[0]?.message?.content || '{}');
        if (Array.isArray(parsed.days) && parsed.days.length > 0) {
          parsedDays = parsed.days;
          extractionMethod = fileDataUrl?.startsWith('data:image/') ? 'openai_vision' : 'openai_text';
        }
      }
    } catch {
      // Fallback cleanly to deterministic line parser below
    }
  }

  if (!parsedDays && sourceType === 'image' && fileDataUrl && !extractedText && !openAiKey) {
    extractionNotice = 'Automatic menu photo OCR requires OPENAI_API_KEY on the server. Enter or edit the weekly PG dishes below to generate an accurate menu analysis.';
  }

  // Deterministic text line parser if AI didn't parse
  if (!parsedDays) {
    parsedDays = parsePgTextToDays(extractedText);
  }

  // Normalize all 7 days cleanly
  const normalizedDays = PG_DAYS.map((dayName, idx) => {
    const match = (parsedDays || []).find(d => String(d.day || '').toLowerCase().startsWith(dayName.slice(0, 3).toLowerCase())) || parsedDays?.[idx] || {};
    return {
      day: dayName,
      breakfast: String(match.breakfast || '').trim(),
      lunch: String(match.lunch || '').trim(),
      snacks: String(match.snacks || '').trim(),
      dinner: String(match.dinner || '').trim()
    };
  });

  const analysis = analyzeNormalizedPgMenu(normalizedDays, profile, dietProfile, adjustedTargets);

  return {
    title: String(title || 'My PG Weekly Menu').trim(),
    sourceType,
    rawText: extractedText,
    parsedMenu: normalizedDays,
    analysis,
    extractionMethod,
    extractionNotice
  };
}

function parsePgTextToDays(text = '') {
  const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const daysMap = new Map();
  let currentDay = 'Monday';

  for (const line of lines) {
    const dayHit = PG_DAYS.find(d => new RegExp(`^${d.slice(0, 3)}\\b`, 'i').test(line));
    if (dayHit) {
      currentDay = dayHit;
      const rest = line.replace(/^[a-z]+[\s:\-|]+/i, '').trim();
      if (!daysMap.has(currentDay)) daysMap.set(currentDay, { day: currentDay, breakfast: '', lunch: '', snacks: '', dinner: '' });
      if (rest) {
        const entry = daysMap.get(currentDay);
        if (!entry.breakfast) entry.breakfast = rest;
        else if (!entry.lunch) entry.lunch = rest;
        else if (!entry.dinner) entry.dinner = rest;
      }
      continue;
    }

    if (!daysMap.has(currentDay)) daysMap.set(currentDay, { day: currentDay, breakfast: '', lunch: '', snacks: '', dinner: '' });
    const entry = daysMap.get(currentDay);
    const lower = line.toLowerCase();
    const cleaned = line.replace(/^(breakfast|bf|lunch|evening|snacks|snack|dinner)[\s:\-]+/i, '').trim();
    if (/^(breakfast|bf)\b/i.test(lower)) entry.breakfast = cleaned;
    else if (/^lunch\b/i.test(lower)) entry.lunch = cleaned;
    else if (/^(evening|snacks?)\b/i.test(lower)) entry.snacks = cleaned;
    else if (/^dinner\b/i.test(lower)) entry.dinner = cleaned;
    else if (!entry.breakfast) entry.breakfast = cleaned;
    else if (!entry.lunch) entry.lunch = cleaned;
    else if (!entry.snacks) entry.snacks = cleaned;
    else entry.dinner = entry.dinner ? `${entry.dinner}, ${cleaned}` : cleaned;
  }

  return Array.from(daysMap.values());
}

function analyzeNormalizedPgMenu(days = [], profile = {}, dietProfile = {}, adjustedTargets = {}) {
  const allItems = days.flatMap(d => [d.breakfast, d.lunch, d.snacks, d.dinner]).filter(Boolean);
  const joined = allItems.join(' | ').toLowerCase();
  const goal = String(profile.primaryGoal || 'General fitness').toLowerCase();
  const isVeg = String(profile.dietaryPreference || '').toLowerCase().includes('veg') && !String(profile.dietaryPreference || '').toLowerCase().includes('non');
  const proteinTarget = Number(adjustedTargets.proteinG || 110);

  const eatMore = [];
  const limitFoods = [];
  const extraToPurchase = [];

  if (/idli|pesarattu|dosa|poha|upma|roti|chapati|phulka|ragi|bhakri/.test(joined)) {
    eatMore.push('Pick steamed Idli, Pesarattu, Poha, and plain Chapatis/Phulkas — lower cooking oil and easier portion control.');
  }
  if (/sambar|dal|rajma|chole|kadala|pappu|rasam/.test(joined)) {
    eatMore.push('Ask for an extra ladle of thick Dal/Sambar/Chole + boiled veggies over white rice for fibre and protein.');
  }
  if (/curd|buttermilk|paneer|egg|chicken|fish/.test(joined)) {
    eatMore.push('Prioritize PG days with Curd, Boiled Eggs, Paneer, Grilled/Curry Chicken or Fish to hit your protein goal.');
  }
  if (eatMore.length === 0) {
    eatMore.push('Fill at least half your PG plate with dal, sambar, vegetable sabzi, and curd before adding extra rice or rotis.');
  }

  if (/puri|poori|bhatura|vada|bonda|samosa|pakora|bajji|fries|parotta|biryani/.test(joined)) {
    limitFoods.push('Limit deep-fried items (Poori, Bhatura, Vada, Samosa, Parotta) to small taste portions once a week — pair with extra dal/curd instead.');
  }
  if (/gulab|jamun|halwa|payasam|kheer|sweet|pastry|chai/.test(joined)) {
    limitFoods.push('Skip liquid calories (sweetened chai multiple times/day) and heavy sugar desserts on regular weekdays.');
  }
  if (/rice/.test(joined)) {
    limitFoods.push(goal.includes('loss')
      ? 'Cap dinner white rice to 1 small katori; swap the rest for chapati + extra dal/curd + cucumber.'
      : 'Keep lunch rice moderate (1–1.5 cups) and add direct protein so meals aren’t 80% carbohydrate.');
  }
  if (limitFoods.length === 0) {
    limitFoods.push('Watch hidden oil in watery PG gravies and avoid double-carb dinners (both rice + 3 chapatis together).');
  }

  extraToPurchase.push(`Target Protein Gap Guard (~${proteinTarget}g/day): Keep affordable room proteins because PG meals usually average only 35–45g/day.`);
  extraToPurchase.push('Roasted Chana / Sattu Pack (₹70): zero cooking needed, easy 10–15g protein snack at 5 PM.');
  if (!isVeg) {
    extraToPurchase.push('Eggs + Electric Kettle (₹7/egg) or Whey Protein scoop on heavy training days.');
  } else {
    extraToPurchase.push('200g Paneer / Curd Cup + Sprouted Moong Box (adds 20–25g vegetarian protein/day affordably).');
  }
  extraToPurchase.push('Cucumber, Carrots & Bananas — fast fibre + micronutrients missing in typical hostel buffets.');

  const dayRecommendations = days.map(d => {
    const notes = [];
    if (/poori|vada|bhatura/i.test(d.breakfast)) notes.push('Breakfast tip: Take 1–2 max or switch to plain bread/eggs/curd if available.');
    else if (d.breakfast) notes.push(`Breakfast looks manageable (${d.breakfast}); add 2 egg whites or 150ml curd.`);
    if (/rice/i.test(d.dinner) && !/dal|paneer|chicken|egg/i.test(d.dinner)) {
      notes.push('Dinner tip: Add curd, boiled eggs, or paneer/sprouts because PG dinner is carb-heavy.');
    }
    if (notes.length === 0 && (d.breakfast || d.lunch || d.dinner)) {
      notes.push('Balance your plate: 1 cup rice OR 2 rotis + double dal/curry + curd.');
    }
    return {
      day: d.day,
      summary: [d.breakfast, d.lunch, d.dinner].filter(Boolean).join(' • ') || 'Not entered yet',
      coachTip: notes.join(' ')
    };
  });

  return {
    itemsAnalyzed: allItems.length,
    eatMore,
    limitFoods,
    extraToPurchase,
    dayRecommendations,
    source: allItems.length > 0 ? 'pg_menu_analysis' : 'pg_general_template'
  };
}

/**
 * Vision AI analysis for Food Photographs & Short Videos (extracted keyframes).
 * ALWAYS requires explicit user confirmation before logging.
 */
export async function analyzeFoodMedia({
  imageDataUrl = '',
  keyframeDataUrls = [],
  mediaType = 'photo', // 'photo' | 'video'
  mealType = 'Lunch',
  userNote = '',
  dietProfile = {},
  adjustedTargets = {},
  recommendedMeal = null,
  seedFoods = []
} = {}) {
  const frames = [];
  if (imageDataUrl && String(imageDataUrl).startsWith('data:image/')) frames.push(imageDataUrl);
  for (const kf of keyframeDataUrls || []) {
    if (kf && String(kf).startsWith('data:image/') && frames.length < 3) frames.push(kf);
  }

  const openAiKey = process.env.OPENAI_API_KEY;
  const regionLabel = [dietProfile.city, dietProfile.state, dietProfile.country].filter(Boolean).join(', ') || 'India';

  if (openAiKey && frames.length > 0) {
    try {
      const prompt = `You are a clinical nutrition & Indian regional cuisine vision expert.
Inspect this ${mediaType === 'video' ? 'set of video frames of a meal' : 'meal photo'} for a user in ${regionLabel} logging ${mealType}.
${userNote ? `User description note: "${userNote}".` : ''}
${recommendedMeal ? `Today's recommended ${mealType} for this user was: "${recommendedMeal.name}" (~${recommendedMeal.scaledCalories || recommendedMeal.calories} kcal, ${recommendedMeal.scaledProteinG || recommendedMeal.proteinG}g protein).` : ''}

Return STRICT JSON:
{
  "detectedDishes": [
    {
      "name": "Dish name (regional/Indian aware if visible)",
      "estimatedPortion": "e.g. 2 medium idlis + 150ml sambar",
      "calories": 350,
      "proteinG": 12,
      "carbsG": 58,
      "fatG": 6,
      "fibreG": 6,
      "visibleIngredients": ["ingredient1", "ingredient2"],
      "isProcessed": false,
      "confidence": 0.85
    }
  ],
  "comparisonWithRecommended": "Honest comparison with recommended meal calories, protein & ingredients.",
  "portionGuidance": "Practical feedback on what looks balanced or what to adjust."
}
Never claim certainty on hidden oils; state reasonable approximate estimates.`;

      const content = [{ type: 'text', text: prompt }];
      frames.forEach(url => content.push({ type: 'image_url', image_url: { url } }));

      const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openAiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content }],
          temperature: 0.2,
          max_tokens: 750
        })
      });

      if (aiRes.ok) {
        const json = await aiRes.json();
        const parsed = JSON.parse(json.choices?.[0]?.message?.content || '{}');
        if (Array.isArray(parsed.detectedDishes) && parsed.detectedDishes.length > 0) {
          return {
            source: 'openai_vision',
            requiresConfirmation: true,
            framesAnalyzed: frames.length,
            detectedDishes: parsed.detectedDishes.map(d => ({
              name: String(d.name || 'Meal Item'),
              estimatedPortion: String(d.estimatedPortion || '1 serving'),
              calories: Math.max(0, Math.round(Number(d.calories || 0))),
              proteinG: Math.max(0, Math.round(Number(d.proteinG || 0) * 10) / 10),
              carbsG: Math.max(0, Math.round(Number(d.carbsG || 0) * 10) / 10),
              fatG: Math.max(0, Math.round(Number(d.fatG || 0) * 10) / 10),
              fibreG: Math.max(0, Math.round(Number(d.fibreG || 0) * 10) / 10),
              visibleIngredients: Array.isArray(d.visibleIngredients) ? d.visibleIngredients : [],
              isProcessed: Boolean(d.isProcessed),
              confidence: Math.min(1, Math.max(0.1, Number(d.confidence || 0.75)))
            })),
            comparisonWithRecommended: parsed.comparisonWithRecommended || '',
            portionGuidance: parsed.portionGuidance || 'Verify portion sizes below before saving to your food diary.'
          };
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  // Honest fallback if OPENAI_API_KEY is missing or note text matched regional dishes
  const noteMatches = [];
  if (userNote && userNote.trim().length >= 2 && Array.isArray(seedFoods)) {
    const q = userNote.trim().toLowerCase();
    for (const f of seedFoods) {
      if (f.name.toLowerCase().includes(q) || q.split(/[\s,]+/).some(w => w.length >= 3 && f.name.toLowerCase().includes(w))) {
        noteMatches.push({
          name: f.name,
          estimatedPortion: f.servingLabel,
          calories: f.calories,
          proteinG: f.proteinG,
          carbsG: f.carbsG,
          fatG: f.fatG,
          fibreG: f.fibreG ?? 4,
          visibleIngredients: ['Matched from your description note & regional database'],
          isProcessed: Boolean(f.isProcessed),
          confidence: 0.65
        });
      }
      if (noteMatches.length >= 3) break;
    }
  }

  const comparison = noteMatches.length > 0 && recommendedMeal
    ? `Matched meal (${noteMatches[0].calories} kcal, ${noteMatches[0].proteinG}g P) vs recommended ${mealType} (${recommendedMeal.scaledCalories || recommendedMeal.calories} kcal, ${recommendedMeal.scaledProteinG || recommendedMeal.proteinG}g P).`
    : 'Configure OPENAI_API_KEY on the backend to enable automatic pixel-level food recognition from photos/videos, or enter/edit the dish details below to confirm and log.';

  return {
    source: noteMatches.length > 0 ? 'description_match' : 'manual_confirm_required',
    requiresConfirmation: true,
    visionConfigured: Boolean(openAiKey),
    framesAnalyzed: frames.length,
    detectedDishes: noteMatches.length > 0 ? noteMatches : [
      {
        name: userNote?.trim() || `${mealType} Dish (Edit & Confirm)`,
        estimatedPortion: '1 standard plate / bowl',
        calories: recommendedMeal?.scaledCalories || recommendedMeal?.calories || 350,
        proteinG: recommendedMeal?.scaledProteinG || recommendedMeal?.proteinG || 15,
        carbsG: recommendedMeal?.scaledCarbsG || recommendedMeal?.carbsG || 45,
        fatG: recommendedMeal?.scaledFatG || recommendedMeal?.fatG || 10,
        fibreG: recommendedMeal?.scaledFibreG || 5,
        visibleIngredients: [],
        isProcessed: false,
        confidence: openAiKey ? 0.5 : 0
      }
    ],
    comparisonWithRecommended: comparison,
    portionGuidance: openAiKey
      ? 'Review the detected dishes and portion sizes before confirming.'
      : 'Vision API key is not configured on the server, so FormFit does not guess hidden ingredients from pixels. Edit the dish/portion below and click Confirm & Log.'
  };
}

/**
 * Generates constructive daily food diary coaching across 5 slots (no false claims on unlogged slots).
 */
export function buildDailyFoodCoaching({
  logs = [],
  adjustedTargets = {},
  recommendedPlan = null
} = {}) {
  const bySlot = {
    Breakfast: logs.filter(l => l.mealType === 'Breakfast'),
    Lunch: logs.filter(l => l.mealType === 'Lunch'),
    'Evening Snacks': logs.filter(l => l.mealType === 'Evening Snacks' || l.mealType === 'Snacks'),
    Dinner: logs.filter(l => l.mealType === 'Dinner'),
    'Additional Snacks': logs.filter(l => l.mealType === 'Additional Snacks')
  };

  const totalCalories = Math.round(logs.reduce((s, l) => s + Number(l.calories || 0), 0));
  const totalProtein = Math.round(logs.reduce((s, l) => s + Number(l.proteinG || 0), 0) * 10) / 10;
  const totalFibre = Math.round(logs.reduce((s, l) => s + Number(l.fibreG || 0), 0) * 10) / 10;
  const processedItems = logs.filter(l => Boolean(l.isProcessed) || /chips|biscuit|soda|cola|noodle|maggi|burger|pizza|pastry|fried|samosa|vada/i.test(l.foodName));

  const targetCal = Number(adjustedTargets.calories || 2000);
  const targetProtein = Number(adjustedTargets.proteinG || 110);
  const targetFibre = Number(adjustedTargets.fibreG || 28);

  const suggestions = [];
  if (logs.length === 0) {
    return {
      totalCalories: 0,
      totalProtein: 0,
      totalFibre: 0,
      loggedSlotCount: 0,
      processedCount: 0,
      suggestions: [
        'No meals logged for this date yet. Log meals as you eat them — FormFit never assumes unlogged meals were skipped.'
      ]
    };
  }

  const missingCore = ['Breakfast', 'Lunch', 'Dinner'].filter(slot => bySlot[slot].length === 0);
  if (missingCore.length > 0 && missingCore.length < 3) {
    suggestions.push(`Unlogged core slot(s) today: ${missingCore.join(', ')}. If you ate them, add them so calorie & protein totals stay accurate.`);
  }

  if (totalProtein < targetProtein * 0.7 && totalCalories >= targetCal * 0.5) {
    suggestions.push(`Protein is currently ${totalProtein}g vs ${targetProtein}g target. Add a regional protein booster (curd, paneer, boiled eggs, roasted chana, sundal, or grilled chicken).`);
  }
  if (totalFibre < targetFibre * 0.5 && logs.length >= 2) {
    suggestions.push(`Fibre intake looks low (${totalFibre}g vs ~${targetFibre}g). Include sambar/dal veggies, greens (keerai/palak), millets, or whole fruit.`);
  }
  if (processedItems.length >= 2) {
    suggestions.push(`Detected ${processedItems.length} ultra-processed/fried snack entries today. Try swapping 1 with sundal, roasted makhana/chana, or buttermilk.`);
  }

  const uniqueFoodNames = new Set(logs.map(l => String(l.foodName).toLowerCase()));
  if (logs.length >= 3 && uniqueFoodNames.size <= 2) {
    suggestions.push('Nutritional variety looks narrow today — rotate dal/lentil types, greens, and protein sources for broader micronutrients.');
  }

  if (suggestions.length === 0) {
    suggestions.push('Balanced meal spread so far! Continue matching portions to your activity-adjusted target.');
  }

  return {
    totalCalories,
    totalProtein,
    totalFibre,
    loggedSlotCount: Object.values(bySlot).filter(arr => arr.length > 0).length,
    processedCount: processedItems.length,
    recommendedComparison: recommendedPlan?.activePlan?.totals
      ? `Actual logged: ~${totalCalories} kcal (${totalProtein}g P) vs Recommended Day Plan: ~${recommendedPlan.activePlan.totals.calories} kcal (${recommendedPlan.activePlan.totals.proteinG}g P)`
      : '',
    suggestions
  };
}

/**
 * Analyses 7 actual days of food logs + workout history WITHOUT assuming unlogged days/meals were skipped.
 */
export function buildWeeklyNutritionIntelligence({
  endDate = new Date().toISOString().split('T')[0],
  profile = {},
  dietProfile = {},
  adjustedTargets = {},
  logsLast7Days = [],
  sessionsLast7Days = [],
  activitiesLast7Days = [],
  pgMenu = null
} = {}) {
  // Build date buckets [endDate - 6 ... endDate]
  const dayDates = [];
  const endObj = new Date(`${endDate}T12:00:00Z`);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(endObj);
    d.setUTCDate(endObj.getUTCDate() - i);
    dayDates.push(d.toISOString().split('T')[0]);
  }

  const logsByDate = new Map();
  dayDates.forEach(d => logsByDate.set(d, []));
  for (const log of logsLast7Days) {
    if (logsByDate.has(log.logDate)) logsByDate.get(log.logDate).push(log);
  }

  const dailyBreakdown = dayDates.map(d => {
    const list = logsByDate.get(d) || [];
    const logged = list.length > 0;
    const calories = Math.round(list.reduce((s, x) => s + Number(x.calories || 0), 0));
    const proteinG = Math.round(list.reduce((s, x) => s + Number(x.proteinG || 0), 0) * 10) / 10;
    const carbsG = Math.round(list.reduce((s, x) => s + Number(x.carbsG || 0), 0) * 10) / 10;
    const fatG = Math.round(list.reduce((s, x) => s + Number(x.fatG || 0), 0) * 10) / 10;
    const fibreG = Math.round(list.reduce((s, x) => s + Number(x.fibreG || 0), 0) * 10) / 10;
    return { date: d, logged, mealCount: list.length, calories, proteinG, carbsG, fatG, fibreG };
  });

  const loggedDays = dailyBreakdown.filter(d => d.logged);
  const loggedDayCount = loggedDays.length;
  const unloggedDayCount = 7 - loggedDayCount;
  const div = Math.max(1, loggedDayCount);

  const avgCalories = loggedDayCount > 0 ? Math.round(loggedDays.reduce((s, d) => s + d.calories, 0) / div) : 0;
  const avgProteinG = loggedDayCount > 0 ? Math.round((loggedDays.reduce((s, d) => s + d.proteinG, 0) / div) * 10) / 10 : 0;
  const avgCarbsG = loggedDayCount > 0 ? Math.round((loggedDays.reduce((s, d) => s + d.carbsG, 0) / div) * 10) / 10 : 0;
  const avgFatG = loggedDayCount > 0 ? Math.round((loggedDays.reduce((s, d) => s + d.fatG, 0) / div) * 10) / 10 : 0;
  const avgFibreG = loggedDayCount > 0 ? Math.round((loggedDays.reduce((s, d) => s + d.fibreG, 0) / div) * 10) / 10 : 0;

  const targetCal = Number(adjustedTargets.calories || 2000);
  const targetProteinG = Number(adjustedTargets.proteinG || 110);
  const targetFibreG = Number(adjustedTargets.fibreG || 28);

  const consistencyPct = Math.round((loggedDayCount / 7) * 100);
  const processedCount = logsLast7Days.filter(l => Boolean(l.isProcessed) || /chips|soda|cola|noodle|maggi|burger|pizza|pastry|fried|samosa/i.test(l.foodName)).length;

  const weeklyWorkouts = sessionsLast7Days.filter(s => s.status === 'completed' || Number(s.total_reps || s.totalReps || 0) > 0);
  const weeklyWorkoutBurn = Math.round(weeklyWorkouts.reduce((s, w) => s + Number(w.estimated_calories ?? w.estimatedCalories ?? 0), 0));
  const avgDailySteps = activitiesLast7Days.length > 0
    ? Math.round(activitiesLast7Days.reduce((s, a) => s + Number(a.steps || 0), 0) / activitiesLast7Days.length)
    : 0;

  const nutritionalGaps = [];
  const improvements = [];

  if (loggedDayCount === 0) {
    nutritionalGaps.push('No food logs recorded in this 7-day window yet. Unlogged days are NOT treated as skipped meals.');
    improvements.push('Start logging at least 1–2 meals per day (via search or photo upload) so next week’s AI diet adapts to your real habits.');
  } else {
    if (unloggedDayCount > 0) {
      nutritionalGaps.push(`${unloggedDayCount} day(s) have no logged food entries — averages above reflect only your ${loggedDayCount} logged day(s), never assuming unlogged days were fasted/skipped.`);
    }
    if (avgProteinG < targetProteinG * 0.8) {
      nutritionalGaps.push(`Protein Gap: Averaging ${avgProteinG}g/day on logged days vs ${targetProteinG}g/day target.`);
      improvements.push('Add one dedicated protein anchor daily (2 boiled eggs / 100g paneer / 40g soya / roasted sattu drink).');
    }
    if (avgFibreG < targetFibreG * 0.7) {
      nutritionalGaps.push(`Fibre Gap: Averaging ${avgFibreG}g/day vs ~${targetFibreG}g recommended for gut & satiety.`);
      improvements.push('Swap refined breakfast items twice a week for ragi, oats, pesarattu, or vegetable-heavy sambar/dal.');
    }
    if (avgCalories < targetCal * 0.78) {
      nutritionalGaps.push(`Calorie Intake Note: Logged days average ~${avgCalories} kcal vs ~${targetCal} kcal target. If logs are complete, avoid sustained under-eating on workout days.`);
    } else if (avgCalories > targetCal * 1.15) {
      nutritionalGaps.push(`Calorie Surplus Note: Logged days average ~${avgCalories} kcal (~${avgCalories - targetCal} kcal above target). Trim oil/fried snacks gently.`);
    }
    if (processedCount >= 3) {
      improvements.push(`Logged ${processedCount} processed snack/fast-food entries this week — shift 2 of them to sundal, roasted chana, or buttermilk.`);
    }
  }

  if (weeklyWorkouts.length > 0 && avgProteinG > 0 && avgProteinG < targetProteinG * 0.85) {
    improvements.push(`You completed ${weeklyWorkouts.length} workout(s) (~${weeklyWorkoutBurn} kcal active burn). Raising daily protein closer to ${targetProteinG}g will directly support recovery.`);
  }

  if (improvements.length === 0) {
    improvements.push('Solid consistency between workouts and logged meals! Keep rotating local veggies and whole proteins next week.');
  }

  const nextWeekPlan = generateRegionalDietPlan({
    profile,
    dietProfile,
    adjustedTargets,
    pgMenu
  });

  return {
    periodStart: dayDates[0],
    periodEnd: dayDates[6],
    loggedDayCount,
    unloggedDayCount,
    totalMealsLogged: logsLast7Days.length,
    consistencyPct,
    averages: {
      calories: avgCalories,
      proteinG: avgProteinG,
      carbsG: avgCarbsG,
      fatG: avgFatG,
      fibreG: avgFibreG
    },
    targets: {
      calories: targetCal,
      proteinG: targetProteinG,
      carbsG: Number(adjustedTargets.carbsG || 220),
      fatG: Number(adjustedTargets.fatG || 65),
      fibreG: targetFibreG
    },
    processedCount,
    workoutSummary: {
      sessionsCompleted: weeklyWorkouts.length,
      caloriesBurned: weeklyWorkoutBurn,
      avgDailySteps
    },
    dailyBreakdown,
    nutritionalGaps,
    improvements,
    recommendedVsActual: loggedDayCount > 0
      ? `On your ${loggedDayCount} logged day(s), intake averaged ${avgCalories} kcal & ${avgProteinG}g protein vs recommended ${targetCal} kcal & ${targetProteinG}g protein.`
      : 'Log meals across at least 2–3 days for a full Recommended vs Actual intake comparison.',
    nextWeekAdjustmentSummary: `Adapted for ${nextWeekPlan.regionMatched} (${dietProfile.livingSituation || 'home'} setup, ${profile.budgetTier || 'Moderate'} budget, goal: ${profile.primaryGoal || 'General fitness'}).`,
    nextWeekPlan
  };
}

/**
 * Generates clean HTML + Plain Subject for Weekly Nutrition Email Reports.
 */
export function buildWeeklyEmailReportHtml({ user = {}, dietProfile = {}, weeklyReport = {} } = {}) {
  const name = escapeHtml(user.name || 'Athlete');
  const region = escapeHtml(weeklyReport.nextWeekPlan?.locationLabel || weeklyReport.nextWeekPlan?.regionMatched || 'India');
  const subject = `FormFit Weekly Diet & Training Intelligence (${weeklyReport.periodStart} to ${weeklyReport.periodEnd})`;

  const planMeals = weeklyReport.nextWeekPlan?.activePlan?.meals || [];
  const foodsToInclude = weeklyReport.nextWeekPlan?.affordableProteinKit?.items?.slice(0, 4).map(i => `<li><strong>${escapeHtml(i.item)}</strong> — ${escapeHtml(i.benefit)}</li>`).join('') || '';
  const foodsToLimit = weeklyReport.pgMenuSummary?.analysis?.limitFoods?.map(x => `<li>${escapeHtml(x)}</li>`).join('') || '<li>Limit deep-fried snacks, sugary beverages, and excess oil in gravies.</li>';

  const html = `<!doctype html>
<html>
<body style="font-family:Segoe UI,Arial,sans-serif;background:#f4f7fb;margin:0;padding:24px;color:#0f172a;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
    <div style="background:linear-gradient(90deg,#0284c7,#0d9488,#f59e0b);padding:24px;color:#ffffff;">
      <h1 style="margin:0;font-size:22px;">FORMFIT Weekly Nutrition Intelligence</h1>
      <p style="margin:6px 0 0;font-size:13px;opacity:0.95;">Hi ${name} • ${region} (${escapeHtml(dietProfile.livingSituation || 'home')}) • ${escapeHtml(weeklyReport.periodStart)} → ${escapeHtml(weeklyReport.periodEnd)}</p>
    </div>
    <div style="padding:24px;font-size:14px;line-height:1.6;">
      <h2 style="font-size:16px;margin-top:0;color:#172554;">1. Weekly Nutrition Summary (${weeklyReport.loggedDayCount}/7 logged days)</h2>
      <p>${escapeHtml(weeklyReport.recommendedVsActual)} Note: ${weeklyReport.unloggedDayCount} unlogged day(s) were never assumed to be skipped meals.</p>
      <table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:13px;">
        <tr style="background:#f8fafc;">
          <td style="padding:8px;border:1px solid #e2e8f0;"><strong>Avg Calories:</strong> ~${weeklyReport.averages.calories} / ${weeklyReport.targets.calories} kcal</td>
          <td style="padding:8px;border:1px solid #e2e8f0;"><strong>Avg Protein:</strong> ${weeklyReport.averages.proteinG} / ${weeklyReport.targets.proteinG}g</td>
        </tr>
        <tr>
          <td style="padding:8px;border:1px solid #e2e8f0;"><strong>Avg Carbs / Fat:</strong> ${weeklyReport.averages.carbsG}g C / ${weeklyReport.averages.fatG}g F</td>
          <td style="padding:8px;border:1px solid #e2e8f0;"><strong>Avg Fibre:</strong> ${weeklyReport.averages.fibreG} / ${weeklyReport.targets.fibreG}g</td>
        </tr>
      </table>

      <h2 style="font-size:16px;color:#172554;">2. Workout & Nutrition Synergy</h2>
      <p>Completed <strong>${weeklyReport.workoutSummary?.sessionsCompleted || 0}</strong> workout(s) (~${weeklyReport.workoutSummary?.caloriesBurned || 0} kcal estimated burn, avg ${weeklyReport.workoutSummary?.avgDailySteps || 0} steps/day). Calorie and protein goals dynamically reflect your active burn rather than subtracting blindly.</p>

      <h2 style="font-size:16px;color:#172554;">3. Recommended Improvements</h2>
      <ul>${(weeklyReport.improvements || []).map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul>

      <h2 style="font-size:16px;color:#172554;">4. Foods to Include & Limit</h2>
      <p><strong>Include:</strong></p><ul>${foodsToInclude}</ul>
      <p><strong>Limit:</strong></p><ul>${foodsToLimit}</ul>

      <h2 style="font-size:16px;color:#172554;">5. Next Week’s Regional Diet Plan (${escapeHtml(weeklyReport.nextWeekPlan?.activePlan?.modeLabel || 'Regional')})</h2>
      <ul>${planMeals.map(m => `<li><strong>${escapeHtml(m.mealType)}:</strong> ${escapeHtml(m.name)} (${escapeHtml(m.portion)} • ~${m.scaledCalories} kcal, ${m.scaledProteinG}g P)</li>`).join('')}</ul>

      <p style="font-size:11px;color:#64748b;margin-top:20px;border-top:1px solid #e2e8f0;padding-top:12px;">Values are approximate estimates for general wellness guidance. You opted into weekly reports in FormFit Diet Settings.</p>
    </div>
  </div>
</body>
</html>`;

  return { subject, html };
}

/**
 * Attempts real email delivery ONLY if SMTP or Resend credentials are configured in env;
 * otherwise preserves transparently in outbox (`queued_outbox`) without false claims.
 */
export async function attemptRealEmailDelivery({ to, subject, html }) {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.SMTP_FROM || process.env.SMTP_USER || 'reports@formfit.local';

  if (resendKey) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${resendKey}` },
        body: JSON.stringify({ from: fromEmail, to: [to], subject, html })
      });
      if (r.ok) {
        const data = await r.json();
        return { deliveryStatus: 'sent_smtp', deliveryNote: `Sent via Resend API (${data.id || 'ok'}) to ${to}.` };
      }
    } catch (err) {
      return { deliveryStatus: 'queued_outbox', deliveryNote: `Resend failed (${err.message}); report saved cleanly in Outbox.` };
    }
  }

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpHost && smtpUser && smtpPass) {
    try {
      await sendMinimalSmtp({ host: smtpHost, port: smtpPort, user: smtpUser, pass: smtpPass, from: fromEmail, to, subject, html });
      return { deliveryStatus: 'sent_smtp', deliveryNote: `Delivered via SMTP (${smtpHost}) to ${to}.` };
    } catch (err) {
      return { deliveryStatus: 'queued_outbox', deliveryNote: `SMTP delivery error (${err.message}); saved in Outbox.` };
    }
  }

  return {
    deliveryStatus: 'queued_outbox',
    deliveryNote: `No SMTP_HOST or RESEND_API_KEY configured on server — report generated and saved in your Email Outbox (ready to preview, copy, or open in your mail client).`
  };
}

function sendMinimalSmtp({ host, port, user, pass, from, to, subject, html }) {
  return new Promise((resolve, reject) => {
    const useTlsDirect = port === 465;
    const sock = useTlsDirect ? tls.connect(port, host, { rejectUnauthorized: true }) : net.createConnection(port, host);
    let step = 0;
    let buf = '';
    const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');

    const fail = (msg) => {
      try { sock.destroy(); } catch {}
      reject(new Error(msg));
    };

    sock.setTimeout(10000, () => fail('SMTP timeout'));
    sock.on('error', (e) => fail(e.message));
    sock.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      if (!buf.includes('\n')) return;
      const lines = buf.trim().split('\n');
      const last = lines[lines.length - 1];
      if (/^\d{3}-/.test(last)) return; // multiline
      buf = '';
      const code = Number(last.slice(0, 3));
      if (code >= 400) return fail(`SMTP ${last}`);

      if (step === 0 && code === 220) {
        step = 1;
        sock.write('EHLO formfit.local\r\n');
      } else if (step === 1 && code === 250) {
        step = 2;
        sock.write('AUTH LOGIN\r\n');
      } else if (step === 2 && code === 334) {
        step = 3;
        sock.write(`${b64(user)}\r\n`);
      } else if (step === 3 && code === 334) {
        step = 4;
        sock.write(`${b64(pass)}\r\n`);
      } else if (step === 4 && code === 235) {
        step = 5;
        sock.write(`MAIL FROM:<${from}>\r\n`);
      } else if (step === 5 && code === 250) {
        step = 6;
        sock.write(`RCPT TO:<${to}>\r\n`);
      } else if (step === 6 && code === 250) {
        step = 7;
        sock.write('DATA\r\n');
      } else if (step === 7 && code === 354) {
        step = 8;
        const msg = [
          `From: FormFit Nutrition <${from}>`,
          `To: <${to}>`,
          `Subject: ${subject}`,
          'MIME-Version: 1.0',
          'Content-Type: text/html; charset=utf-8',
          '',
          html,
          '.'
        ].join('\r\n');
        sock.write(`${msg}\r\n`);
      } else if (step === 8 && code === 250) {
        step = 9;
        sock.write('QUIT\r\n');
        sock.end();
        resolve(true);
      }
    });
  });
}

function escapeHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
