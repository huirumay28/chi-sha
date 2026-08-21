#!/usr/bin/env python3
"""
Fetch team's Google Maps saved list and update restaurants.json

Usage: python3 scripts/refresh-maps-list.py
"""

import json
import re
import math
from datetime import datetime
from urllib.request import urlopen, Request
from urllib.parse import quote

# Constants
MAPS_LIST_URL = "https://maps.app.goo.gl/QhRrDB5GQXvDWRKj9"
LIST_ID = "anB70NorDLLCRSNGhar5aQ"
ENTITYLIST_URL = f"https://www.google.com/maps/preview/entitylist/getlist?hl=zh-TW&gl=tw&pb=!1m1!1s{LIST_ID}!2e2!3e2!4i10000!16b1"

ORIGIN = {
    "name": "公司",
    "address": "台北市大安區信義路四段6號",
    "floor": "6F",
    "note": "大安捷運廣場／大安站4號出口",
    "lat": 25.03311,
    "lng": 121.54355
}

# Off-list restaurants for adventure (on_list: false)
OFF_LIST_RESTAURANTS = [
    {"name": "金仙魚丸 忠孝店", "cuisine": "台式小吃", "price_min": 80, "price_max": 120, "fat_score": 45, "fullness_score": 55, "adventure_score": 10, "tags": ["魚丸", "湯麵", "便宜"], "lat": 25.0418, "lng": 121.5436},
    {"name": "八方雲集 大安店", "cuisine": "中式餃子", "price_min": 70, "price_max": 150, "fat_score": 55, "fullness_score": 70, "adventure_score": 5, "tags": ["鍋貼", "便宜", "連鎖"], "lat": 25.0329, "lng": 121.5438},
    {"name": "台鐵便當本舖 大安店", "cuisine": "台式便當", "price_min": 90, "price_max": 150, "fat_score": 65, "fullness_score": 80, "adventure_score": 10, "tags": ["排骨", "便當", "懷舊"], "lat": 25.0335, "lng": 121.5442},
    {"name": "摩斯漢堡 大安店", "cuisine": "日式漢堡", "price_min": 100, "price_max": 180, "fat_score": 55, "fullness_score": 70, "adventure_score": 15, "tags": ["漢堡", "日式", "連鎖"], "lat": 25.0328, "lng": 121.5440},
    {"name": "SUBWAY 復興店", "cuisine": "美式輕食", "price_min": 120, "price_max": 180, "fat_score": 40, "fullness_score": 65, "adventure_score": 15, "tags": ["潛艇堡", "自選", "連鎖"], "lat": 25.0340, "lng": 121.5435},
    {"name": "CoCo壹番屋 大安店", "cuisine": "日式咖哩", "price_min": 160, "price_max": 250, "fat_score": 60, "fullness_score": 80, "adventure_score": 18, "tags": ["咖哩", "定食", "連鎖"], "lat": 25.0342, "lng": 121.5441},
    {"name": "丼賞和食 建國店", "cuisine": "日式丼飯", "price_min": 120, "price_max": 200, "fat_score": 55, "fullness_score": 75, "adventure_score": 20, "tags": ["丼飯", "定食", "平價"], "lat": 25.0354, "lng": 121.5370},
    {"name": "品川蘭 大安店", "cuisine": "日式拉麵", "price_min": 160, "price_max": 240, "fat_score": 68, "fullness_score": 78, "adventure_score": 22, "tags": ["拉麵", "豚骨", "連鎖"], "lat": 25.0348, "lng": 121.5425},
    {"name": "爭鮮迴轉壽司 微風廣場", "cuisine": "日式壽司", "price_min": 150, "price_max": 300, "fat_score": 40, "fullness_score": 70, "adventure_score": 30, "tags": ["壽司", "迴轉", "多樣"], "lat": 25.0358, "lng": 121.5432},
    {"name": "三媽臭臭鍋 東區店", "cuisine": "台式小火鍋", "price_min": 130, "price_max": 200, "fat_score": 70, "fullness_score": 85, "adventure_score": 25, "tags": ["火鍋", "臭臭鍋", "平價"], "lat": 25.0413, "lng": 121.5501},
    {"name": "欣葉台菜 信義店", "cuisine": "台菜餐廳", "price_min": 250, "price_max": 400, "fat_score": 70, "fullness_score": 85, "adventure_score": 30, "tags": ["台菜", "合菜", "精緻"], "lat": 25.0336, "lng": 121.5645},
    {"name": "Café 1911 復興店", "cuisine": "美式早午餐", "price_min": 180, "price_max": 320, "fat_score": 52, "fullness_score": 65, "adventure_score": 45, "tags": ["早午餐", "咖啡", "舒適"], "lat": 25.0365, "lng": 121.5439},
]


def haversine_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two points in km"""
    R = 6371  # Earth radius in km
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    return R * c


def estimate_walking_time(distance_km):
    """Estimate walking time at 4.5 km/h, add 1 min buffer, clamp 3-20"""
    minutes = (distance_km / 4.5) * 60 + 1
    return max(3, min(20, round(minutes)))


def make_slug(name):
    """Create stable ID slug from restaurant name"""
    # Remove non-alphanumeric, lowercase, replace spaces with hyphens
    slug = re.sub(r'[^\w\s-]', '', name.lower())
    slug = re.sub(r'[-\s]+', '-', slug)
    return slug[:50]  # Limit length


def infer_cuisine(name):
    """Infer cuisine type from restaurant name"""
    if any(kw in name for kw in ['拉麵', '麵屋', 'ラーメン']):
        return '日式拉麵'
    if any(kw in name for kw in ['火鍋', '鍋物', '石頭鍋']):
        return '火鍋'
    if any(kw in name for kw in ['壽司', 'sushi']):
        return '日式壽司'
    if any(kw in name for kw in ['丼', '鮮五丼', '丼飯']):
        return '日式丼飯'
    if any(kw in name for kw in ['漢堡', 'burger', 'Burger']):
        return '美式漢堡'
    if any(kw in name for kw in ['咖哩', 'curry', 'CoCo']):
        return '日式咖哩'
    if any(kw in name for kw in ['小籠包', '鼎泰豐']):
        return '台式小籠包'
    if any(kw in name for kw in ['牛肉麵', '永康']):
        return '台式牛肉麵'
    if any(kw in name for kw in ['泰式', 'Thai', '大心']):
        return '泰式料理'
    if any(kw in name for kw in ['港點', '點心', '添好運', '點點心']):
        return '港式點心'
    if any(kw in name for kw in ['韓式', '韓國', 'Korean']):
        return '韓式料理'
    if any(kw in name for kw in ['Pizza', 'pizza', '披薩']):
        return '義式披薩'
    if any(kw in name for kw in ['便當', '便当']):
        return '台式便當'
    if any(kw in name for kw in ['早午餐', 'Brunch', 'Diner']):
        return '美式早午餐'
    if any(kw in name for kw in ['Café', 'Coffee', '咖啡']):
        return '咖啡廳'
    if any(kw in name for kw in ['川菜', '四川', '麻辣']):
        return '川菜'
    if any(kw in name for kw in ['粥', '清粥']):
        return '台式粥品'
    if any(kw in name for kw in ['鐵板', 'ステーキ']):
        return '鐵板料理'
    if any(kw in name for kw in ['串燒', '炭火', '燒鳥']):
        return '日式串燒'
    return '綜合料理'


def infer_attributes(name, cuisine):
    """Infer price, fat_score, fullness_score from name and cuisine"""
    # Price guesses
    if any(kw in name for kw in ['便當', '小吃', '便宜', '平價']):
        price_min, price_max = 80, 150
    elif any(kw in name for kw in ['米其林', '鼎泰豐', '欣葉', '高級']):
        price_min, price_max = 200, 400
    elif '火鍋' in cuisine or 'Pizza' in name:
        price_min, price_max = 200, 350
    elif '拉麵' in cuisine or '丼' in name:
        price_min, price_max = 150, 280
    elif '早午餐' in cuisine or 'Café' in name:
        price_min, price_max = 180, 320
    else:
        price_min, price_max = 120, 250
    
    # Fat score
    if any(kw in cuisine for kw in ['火鍋', '燒肉', '拉麵', '漢堡', '披薩']):
        fat_score = 70
    elif any(kw in cuisine for kw in ['輕食', '沙拉', '波奇', '咖啡廳']):
        fat_score = 40
    else:
        fat_score = 55
    
    # Fullness score
    if any(kw in cuisine for kw in ['火鍋', '燒肉', '吃到飽']):
        fullness_score = 90
    elif any(kw in cuisine for kw in ['丼飯', '便當', '拉麵']):
        fullness_score = 80
    elif any(kw in cuisine for kw in ['輕食', '咖啡', '早午餐']):
        fullness_score = 65
    else:
        fullness_score = 70
    
    # Tags
    tags = []
    if '米其林' in name:
        tags.append('米其林')
    if any(kw in name for kw in ['連鎖', 'CoCo', '摩斯', 'SUBWAY']):
        tags.append('連鎖')
    if price_max < 150:
        tags.append('平價')
    if fat_score > 70:
        tags.append('重口味')
    if '火鍋' in cuisine:
        tags.append('冷氣')
    
    return price_min, price_max, fat_score, fullness_score, tags


def fetch_maps_list():
    """Fetch restaurant list from Google Maps"""
    print(f"Fetching: {ENTITYLIST_URL}")
    
    req = Request(ENTITYLIST_URL, headers={
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    })
    
    try:
        with urlopen(req) as response:
            data = response.read().decode('utf-8')
        
        # Strip XSSI prefix
        if data.startswith(")]}'\n"):
            data = data[5:]
        
        parsed = json.loads(data)
        places = parsed[0][8] if len(parsed) > 0 and len(parsed[0]) > 8 else []
        
        restaurants = []
        for p in places:
            if len(p) < 2:
                continue
            
            name = p[2] if len(p) > 2 else None
            note = p[3] if len(p) > 3 else None
            
            if not name:
                continue
            
            # Extract coordinates
            lat = p[1][5][2] if len(p) > 1 and len(p[1]) > 5 and len(p[1][5]) > 2 else None
            lng = p[1][5][3] if len(p) > 1 and len(p[1]) > 5 and len(p[1][5]) > 3 else None
            
            if not lat or not lng:
                print(f"  Warning: No coordinates for {name}, skipping")
                continue
            
            restaurants.append({
                'name': name,
                'note': note,
                'lat': lat,
                'lng': lng
            })
        
        print(f"✓ Fetched {len(restaurants)} restaurants from Maps list")
        return restaurants
        
    except Exception as e:
        print(f"✗ Error fetching Maps list: {e}")
        print("  Using fallback empty list")
        return []


def build_restaurant_entry(place, on_list=True):
    """Build a complete restaurant entry"""
    name = place['name']
    lat = place['lat']
    lng = place['lng']
    
    # Calculate walking time
    distance_km = haversine_distance(ORIGIN['lat'], ORIGIN['lng'], lat, lng)
    walking_minutes = estimate_walking_time(distance_km)
    
    # Infer attributes
    cuisine = place.get('cuisine') or infer_cuisine(name)
    price_min, price_max, fat_score, fullness_score, tags = infer_attributes(name, cuisine)
    
    # Override with provided values if any
    if 'price_min' in place:
        price_min = place['price_min']
    if 'price_max' in place:
        price_max = place['price_max']
    if 'fat_score' in place:
        fat_score = place['fat_score']
    if 'fullness_score' in place:
        fullness_score = place['fullness_score']
    if 'tags' in place:
        tags = place['tags']
    
    # Adventure score based on on_list status
    adventure_score = place.get('adventure_score', 50 if on_list else 80)
    
    # Build walking directions URL
    origin_encoded = quote(ORIGIN['address'])
    dest_encoded = quote(f"{name} 台北大安")
    maps_url = f"https://www.google.com/maps/dir/?api=1&origin={origin_encoded}&destination={dest_encoded}&travelmode=walking"
    
    return {
        'id': make_slug(name),
        'name': name,
        'cuisine': cuisine,
        'price_min': price_min,
        'price_max': price_max,
        'walking_minutes': walking_minutes,
        'fat_score': fat_score,
        'fullness_score': fullness_score,
        'adventure_score': adventure_score,
        'rating': 4.0,
        'tags': tags,
        'lat': lat,
        'lng': lng,
        'on_list': on_list,
        'google_maps_url': maps_url
    }


def main():
    print("Refreshing restaurants from Google Maps list...")
    print()
    
    # Fetch from Maps
    maps_places = fetch_maps_list()
    
    # Build on-list restaurants
    on_list_restaurants = [build_restaurant_entry(p, on_list=True) for p in maps_places]
    
    # Build off-list restaurants (for adventure)
    off_list_restaurants = [build_restaurant_entry(p, on_list=False) for p in OFF_LIST_RESTAURANTS]
    
    # Combine
    all_restaurants = on_list_restaurants + off_list_restaurants
    
    # Build final JSON structure
    output = {
        'origin': ORIGIN,
        'source': {
            'type': 'google_maps_list',
            'name': '中午吃什麼',
            'share_url': MAPS_LIST_URL,
            'list_id': LIST_ID,
            'fetched_at': datetime.utcnow().isoformat() + 'Z'
        },
        'restaurants': all_restaurants
    }
    
    # Write to file
    output_path = 'restaurants.json'
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    
    print()
    print(f"✓ Updated {output_path}")
    print(f"  On-list (from Maps): {len(on_list_restaurants)}")
    print(f"  Off-list (adventure): {len(off_list_restaurants)}")
    print(f"  Total: {len(all_restaurants)}")
    
    # Validate
    with open(output_path, 'r', encoding='utf-8') as f:
        json.load(f)  # Will raise if invalid
    print(f"✓ JSON is valid")


if __name__ == '__main__':
    main()
