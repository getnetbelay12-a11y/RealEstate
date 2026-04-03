import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import MapView, { Marker } from 'react-native-maps';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE || 'http://127.0.0.1:6001';

const PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80';

const CITY_OPTIONS = ['Addis Ababa', 'Adama', 'Bahir Dar', 'Hawassa', 'Dire Dawa'];

const PROPERTY_TYPE_OPTIONS = [
  { label: 'All', value: '' },
  { label: 'Home', value: 'house' },
  { label: 'Villa', value: 'villa' },
  { label: 'Apartment', value: 'apartment' },
  { label: 'Condominium', value: 'condo' },
  { label: 'Land', value: 'land' }
];

const ADDIS_SUBCITY_AREAS = {
  Bole: [
    'Bole',
    'Bole Medhanialem',
    'Gerji',
    'CMC',
    'Summit',
    'Ayat',
    'Rwanda',
    'Wollo Sefer',
    '22 Mazoria',
    'Megenagna',
    'Gurd Shola',
    'Bole Bulbula',
    'Bole Arabsa',
    'Urael',
    'Millennium',
    'Hayahulet'
  ],
  Yeka: [
    'Megenagna',
    'Ayat',
    'CMC',
    'Kotebe',
    'Shola',
    'Yeka Hills',
    'Gurd Shola',
    'Kara',
    'Bole Michael',
    'Summit (partial)',
    '24 Kebele',
    'Civil Service'
  ],
  Kirkos: ['Kazanchis', 'Meskel Square', 'Bambis', 'Mexico', 'Sarbet', 'Gotera', 'Wello Sefer'],
  Arada: ['Piassa', 'Arat Kilo', 'Sidist Kilo', 'Teklehaimanot', 'Urael', 'Addisu Gebeya', 'Ras Mekonnen'],
  Lideta: ['Lideta', 'Tor Hailoch', 'Abenet', 'Kolfe Bridge', 'Mekanisa (border area)'],
  'Kolfe Keranio': ['Kolfe', 'Asko', 'Kara Kore', 'Bethel', 'Kera', 'Alem Bank'],
  'Nifas Silk-Lafto': ['Sarbet', 'Lafto', 'Jemo', 'Lebu', 'Hayahulet', 'Mekanisa', 'Gotera', 'Bisrate Gabriel'],
  'Akaky Kaliti': ['Kaliti', 'Akaky', 'Gelan', 'Tulu Dimtu', 'Kilinto'],
  Gullele: ['Entoto', 'Shiro Meda', 'Addisu Gebeya', 'Sidist Kilo (partial)'],
  'Addis Ketema': ['Merkato', 'Sebategna', 'Menalesh Tera', 'Addis Ketema Center'],
  'Lemi Kura': ['Ayat', 'Tafo', 'Bole Arabsa', 'Yerer']
};

function getSubCitiesForCity(city) {
  if (String(city || '').toLowerCase() !== 'addis ababa') return [];
  const set = new Set();
  Object.values(ADDIS_SUBCITY_AREAS).forEach((areas) => {
    areas.forEach((area) => set.add(area));
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function getImages(item) {
  if (!Array.isArray(item?.images) || item.images.length === 0) return [PLACEHOLDER_IMAGE];
  const urls = item.images
    .map((img) => (typeof img === 'string' ? img : img?.url))
    .filter(Boolean);
  return urls.length ? urls : [PLACEHOLDER_IMAGE];
}

function formatPrice(value) {
  const amount = Number(value || 0);
  return amount ? `ETB ${amount.toLocaleString()}` : 'Price on request';
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function formatVisitDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function formatVisitTime(date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function parseVisitDateTime(dateText, timeText) {
  const d = String(dateText || '').trim();
  const t = String(timeText || '').trim();
  if (!d || !t) return null;

  const timeMatch = t.match(/^(\d{1,2}):(\d{2})$/);
  if (!timeMatch) return null;
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }

  let year;
  let month;
  let day;
  const dashed = d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const compact = d.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dashed) {
    year = Number(dashed[1]);
    month = Number(dashed[2]);
    day = Number(dashed[3]);
  } else if (compact) {
    year = Number(compact[1]);
    month = Number(compact[2]);
    day = Number(compact[3]);
  } else {
    return null;
  }

  const parsed = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

function listingMeta(item) {
  const beds = Number(item?.bedrooms || 0);
  const baths = Number(item?.bathrooms || 0);
  const area = Number(item?.area || 0);
  return `${beds} beds  ${baths} baths  ${area ? `${area.toLocaleString()} sq.ft` : 'Area N/A'}`;
}

function listingAddress(item) {
  const street = item?.address?.street || item?.miniCity || 'Prime Area';
  const city = item?.address?.city || 'Addis Ababa';
  return `${street}, ${city}`;
}

function getCoordinates(item, idx) {
  const coords = item?.geoLocation?.coordinates;
  if (Array.isArray(coords) && coords.length === 2) {
    const [lng, lat] = coords;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { latitude: lat, longitude: lng };
    }
  }
  return {
    latitude: 9.03 + ((idx % 7) - 3) * 0.009,
    longitude: 38.74 + ((idx % 9) - 4) * 0.01
  };
}

function OptionRow({ label, selected, onPress }) {
  return (
    <TouchableOpacity style={styles.optionRow} onPress={onPress}>
      <Text style={styles.optionText}>{label}</Text>
      <Text style={styles.optionRadio}>{selected ? '◉' : '○'}</Text>
    </TouchableOpacity>
  );
}

function TabItem({ label, icon, active, onPress }) {
  return (
    <TouchableOpacity style={styles.tabItem} onPress={onPress}>
      <Text style={[styles.tabIcon, active && styles.tabActive]}>{icon}</Text>
      <Text style={[styles.tabLabel, active && styles.tabActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function App() {
  const [tab, setTab] = useState('Find Homes');

  const [query, setQuery] = useState('');
  const [searchMode, setSearchMode] = useState('buy');
  const [propertyType, setPropertyType] = useState('');
  const [selectedCity, setSelectedCity] = useState('Addis Ababa');
  const [selectedMiniCity, setSelectedMiniCity] = useState('');

  const [showModeMenu, setShowModeMenu] = useState(false);
  const [showPropertyTypeMenu, setShowPropertyTypeMenu] = useState(false);
  const [showCityMenu, setShowCityMenu] = useState(false);
  const [showSubCityMenu, setShowSubCityMenu] = useState(false);

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savedIds, setSavedIds] = useState({});

  const [token, setToken] = useState('');
  const [user, setUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authRole, setAuthRole] = useState('buyer');
  const [phone, setPhone] = useState('');
  const [pendingPhone, setPendingPhone] = useState('');
  const [otp, setOtp] = useState('');

  const [detailProperty, setDetailProperty] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const [showVisitModal, setShowVisitModal] = useState(false);
  const [visitListing, setVisitListing] = useState(null);
  const [visitDate, setVisitDate] = useState('');
  const [visitTime, setVisitTime] = useState('');
  const [visitNotes, setVisitNotes] = useState('');
  const [visitSubmitted, setVisitSubmitted] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tempDateValue, setTempDateValue] = useState(new Date());
  const [tempTimeValue, setTempTimeValue] = useState(new Date());

  const [showChatModal, setShowChatModal] = useState(false);
  const [activeConversation, setActiveConversation] = useState(null);
  const [chatText, setChatText] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadIntent, setLeadIntent] = useState('buy');
  const [pendingAction, setPendingAction] = useState(null);

  const [selectedMapListingId, setSelectedMapListingId] = useState(null);

  const modeLabel = searchMode === 'rent' ? 'For rent' : 'For sale';
  const subCities = useMemo(() => getSubCitiesForCity(selectedCity), [selectedCity]);

  const mapListings = useMemo(
    () => listings.map((item, idx) => ({ item, coords: getCoordinates(item, idx) })),
    [listings]
  );

  const selectedMapItem = useMemo(
    () => listings.find((row) => row._id === selectedMapListingId) || listings[0] || null,
    [listings, selectedMapListingId]
  );

  const mapRegion = useMemo(() => {
    if (selectedMapItem) {
      const c = getCoordinates(selectedMapItem, 0);
      return { ...c, latitudeDelta: 0.06, longitudeDelta: 0.06 };
    }
    if (!mapListings.length) {
      return { latitude: 9.03, longitude: 38.74, latitudeDelta: 0.14, longitudeDelta: 0.14 };
    }
    const lat = mapListings.reduce((a, r) => a + r.coords.latitude, 0) / mapListings.length;
    const lng = mapListings.reduce((a, r) => a + r.coords.longitude, 0) / mapListings.length;
    return { latitude: lat, longitude: lng, latitudeDelta: 0.14, longitudeDelta: 0.14 };
  }, [mapListings, selectedMapItem]);

  function authHeaders() {
    return token
      ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
      : { 'Content-Type': 'application/json' };
  }

  async function api(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, options);
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || data?.message || 'Request failed');
    return data;
  }

  async function loadListings() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('city', selectedCity);
      if (selectedMiniCity) params.set('q', selectedMiniCity);
      if (query.trim()) params.set('q', query.trim());
      if (propertyType) params.set('propertyType', propertyType);
      params.set('listingType', searchMode === 'rent' ? 'rent' : 'sale');
      params.set('sortBy', 'featured');
      params.set('limit', '40');
      const data = await api(`/api/search/listings?${params.toString()}`);
      setListings(data?.properties || []);
    } catch (err) {
      setError(err.message || 'Failed to load homes');
      setListings([]);
    } finally {
      setLoading(false);
    }
  }

  async function requestOtp() {
    try {
      const phoneToUse = (phone || leadPhone || '').trim();
      if (!phoneToUse) {
        setNotice('Phone is required.');
        return;
      }

      const data = await api('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneToUse, purpose: 'login', role: authRole })
      });
      setPhone(phoneToUse);
      setPendingPhone(data?.phone || phoneToUse);
      if (data?.otpCode) {
        const debugCode = String(data.otpCode);
        setOtp(debugCode);
        const verified = await api('/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: data?.phone || phoneToUse, code: debugCode, purpose: 'login', role: authRole })
        });
        setToken(verified.accessToken || verified.token || '');
        setUser(verified.user || null);
        setShowAuthModal(false);
        setNotice(`Logged in: ${verified.user?.phone || ''}`);
        return;
      }
      setNotice('OTP sent');
    } catch (err) {
      setNotice(err.message);
    }
  }

  async function verifyOtp() {
    try {
      const data = await api('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: pendingPhone || phone, code: otp, purpose: 'login', role: authRole })
      });
      setToken(data.accessToken || data.token || '');
      setUser(data.user || null);
      setShowAuthModal(false);
      setNotice(`Logged in: ${data.user?.phone || ''}`);
    } catch (err) {
      setNotice(err.message);
    }
  }

  function requireLogin() {
    if (token) return true;
    setShowLeadModal(false);
    setShowDetailModal(false);
    setShowVisitModal(false);
    setShowChatModal(false);
    setShowAuthModal(true);
    setNotice('Please share your phone first.');
    return false;
  }

  function openInterest(intent, action = null) {
    setLeadIntent(intent);
    setPendingAction(action);
    setShowLeadModal(true);
  }

  function executePendingAction(action) {
    if (!action || !action.type) return;
    if (action.type === 'sell') {
      setTab('My Home');
      return;
    }
    const listing = listings.find((row) => row._id === action.listingId);
    if (!listing) {
      setNotice('Listing not found. Please try again.');
      return;
    }
    if (action.type === 'contact') {
      contactAgent(listing);
      return;
    }
    if (action.type === 'visit') {
      openVisitRequest(listing);
    }
  }

  function submitInterest() {
    if (!leadPhone.trim()) {
      setNotice('Phone is required.');
      return;
    }

    setShowLeadModal(false);
    setPhone(leadPhone.trim());
    setNotice(`Thanks. We saved your ${leadIntent} interest.`);

    if (pendingAction && !token) {
      setShowLeadModal(false);
      setShowDetailModal(false);
      setShowVisitModal(false);
      setShowChatModal(false);
      setShowAuthModal(true);
      setNotice('Thanks. Verify OTP to continue this action.');
      return;
    }

    if (pendingAction) {
      const next = pendingAction;
      setPendingAction(null);
      executePendingAction(next);
    }
  }

  function getParticipantId(property) {
    const owner = property?.ownerUserId;
    if (typeof owner === 'string') return owner;
    if (owner?._id) return owner._id;
    const listedBy = property?.listedBy;
    if (typeof listedBy === 'string') return listedBy;
    if (listedBy?._id) return listedBy._id;
    return null;
  }

  async function contactAgent(property) {
    if (!token) {
      openInterest(searchMode === 'rent' ? 'rent' : 'buy', { type: 'contact', listingId: property?._id });
      return;
    }
    if (!requireLogin()) return;
    const participantId = getParticipantId(property);
    if (!participantId) return setNotice('No agent/owner linked to this listing yet.');

    try {
      const conversation = await api('/api/chats/conversations', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ participantId, propertyId: property._id })
      });
      setActiveConversation(conversation);
      setChatMessages([]);
      setShowChatModal(true);
      const messages = await api(`/api/chats/conversations/${conversation._id}/messages`, {
        headers: authHeaders()
      });
      setChatMessages(messages?.messages || []);
    } catch (err) {
      setNotice(err.message);
    }
  }

  async function sendChatMessage() {
    if (!activeConversation?._id || !chatText.trim()) return;
    try {
      await api(`/api/chats/conversations/${activeConversation._id}/messages`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ text: chatText.trim() })
      });
      setChatText('');
      const messages = await api(`/api/chats/conversations/${activeConversation._id}/messages`, {
        headers: authHeaders()
      });
      setChatMessages(messages?.messages || []);
    } catch (err) {
      setNotice(err.message);
    }
  }

  function openVisitRequest(listing) {
    if (!token) {
      openInterest(searchMode === 'rent' ? 'rent' : 'buy', { type: 'visit', listingId: listing?._id });
      return;
    }
    if (!requireLogin()) return;
    setVisitListing(listing);
    setVisitDate('');
    setVisitTime('');
    setVisitNotes('');
    setTempDateValue(new Date());
    setTempTimeValue(new Date());
    setShowVisitModal(true);
  }

  function openDatePicker() {
    if (visitDate) {
      const parsed = new Date(`${visitDate}T12:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        setTempDateValue(parsed);
      }
    }
    setShowDatePicker(true);
  }

  function openTimePicker() {
    if (visitTime) {
      const [hour, minute] = visitTime.split(':').map((v) => Number(v));
      if (Number.isFinite(hour) && Number.isFinite(minute)) {
        const next = new Date();
        next.setHours(hour, minute, 0, 0);
        setTempTimeValue(next);
      }
    }
    setShowTimePicker(true);
  }

  async function submitVisitRequest() {
    if (!visitListing?._id) return;
    if (!visitDate || !visitTime) return setNotice('Set date and time first.');
    const when = parseVisitDateTime(visitDate, visitTime);
    if (!when) return setNotice('Invalid date/time format.');

    try {
      await api('/api/viewings', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          propertyId: visitListing._id,
          hostUserId: getParticipantId(visitListing) || undefined,
          scheduledAt: when.toISOString(),
          notes: visitNotes,
          status: 'scheduled'
        })
      });
      setShowVisitModal(false);
      setVisitSubmitted(true);
      setNotice('Visit request submitted');
    } catch (err) {
      setNotice(err.message);
    }
  }

  useEffect(() => {
    if (tab === 'Find Homes' || tab === 'Map') {
      loadListings();
    }
  }, [tab, selectedCity, selectedMiniCity, propertyType, searchMode]);

  useEffect(() => {
    if (!token || !pendingAction) return;
    const next = pendingAction;
    setPendingAction(null);
    executePendingAction(next);
  }, [token, pendingAction]);

  function renderListingCard({ item }) {
    const saved = Boolean(savedIds[item._id]);

    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.cardImageWrap}
          onPress={() => {
            setDetailProperty(item);
            setShowDetailModal(true);
          }}
          activeOpacity={0.95}
        >
          <Image source={{ uri: getImages(item)[0] }} style={styles.cardImage} />
          <View style={styles.tagRow}>
            <Text style={styles.tagPrimary}>REDFIN COMING SOON</Text>
            <Text style={styles.tagSecondary}>3D WALKTHROUGH</Text>
          </View>
          <TouchableOpacity style={styles.heartBtn} onPress={() => setSavedIds((p) => ({ ...p, [item._id]: !saved }))}>
            <Text style={styles.heartText}>{saved ? '♥' : '♡'}</Text>
          </TouchableOpacity>
        </TouchableOpacity>

        <View style={styles.cardBody}>
          <View style={styles.priceRow}>
            <Text style={styles.priceText}>{formatPrice(item.price)}</Text>
            <Text style={styles.shareText}>↗</Text>
          </View>
          <Text style={styles.metaText}>{listingMeta(item)}</Text>
          <TouchableOpacity
            onPress={() => {
              setSelectedMapListingId(item._id);
              setTab('Map');
            }}
          >
            <Text style={styles.addressText}>{listingAddress(item)}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function renderSearchScreen() {
    return (
      <>
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor="#9ca3af"
              style={styles.searchInput}
              onSubmitEditing={loadListings}
            />
          </View>
          <TouchableOpacity style={styles.gearBtn} onPress={() => setShowModeMenu(true)}>
            <Text style={styles.gearText}>⚙︎</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dropRow}>
          <TouchableOpacity style={styles.dropBtn} onPress={() => setShowModeMenu(true)}>
            <Text style={styles.dropText}>{modeLabel}</Text>
            <Text style={styles.dropArrow}>▾</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dropBtn} onPress={() => setShowPropertyTypeMenu(true)}>
            <Text style={styles.dropText}>
              {PROPERTY_TYPE_OPTIONS.find((o) => o.value === propertyType)?.label || 'All'}
            </Text>
            <Text style={styles.dropArrow}>▾</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dropBtn} onPress={() => setShowCityMenu(true)}>
            <Text style={styles.dropText}>{selectedCity}</Text>
            <Text style={styles.dropArrow}>▾</Text>
          </TouchableOpacity>
        </ScrollView>

        <Text style={styles.countText}>{listings.length} results</Text>
        <View style={styles.recommendedRow}>
          <Text style={styles.recommendedIcon}>⇅</Text>
          <Text style={styles.recommendedText}>Recommended</Text>
        </View>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {loading ? (
          <ActivityIndicator style={{ marginTop: 24 }} size="large" color="#111827" />
        ) : (
          <FlatList
            data={listings}
            keyExtractor={(item) => item._id}
            renderItem={renderListingCard}
            contentContainerStyle={{ paddingBottom: 120 }}
            ListEmptyComponent={
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No homes found</Text>
                <Text style={styles.emptySub}>Change filters or city and try again.</Text>
              </View>
            }
            refreshing={loading}
            onRefresh={loadListings}
          />
        )}
      </>
    );
  }

  function renderMapScreen() {
    return (
      <View style={styles.mapScreen}>
        <MapView style={styles.map} initialRegion={mapRegion} region={mapRegion}>
          {mapListings.map(({ item, coords }) => (
            <Marker
              key={item._id}
              coordinate={coords}
              pinColor={item._id === selectedMapItem?._id ? '#dc2626' : '#1f2937'}
              onPress={() => setSelectedMapListingId(item._id)}
            />
          ))}
        </MapView>
        {selectedMapItem ? (
          <View style={styles.mapInfoCard}>
            <Text style={styles.mapInfoPrice}>{formatPrice(selectedMapItem.price)}</Text>
            <Text style={styles.mapInfoAddress}>{listingAddress(selectedMapItem)}</Text>
          </View>
        ) : null}
      </View>
    );
  }

  function renderMyHome() {
    return (
      <View style={styles.simpleScreen}>
        <TouchableOpacity style={styles.sellCard} onPress={() => setShowModeMenu(true)}>
          <Text style={styles.sellTitle}>Sell my home</Text>
          <Text style={styles.sellSub}>Open mode menu and choose Sell my home.</Text>
        </TouchableOpacity>
      </View>
    );
  }

  function renderPlaceholder(title) {
    return (
      <View style={styles.simpleScreen}>
        <Text style={styles.placeholderTitle}>{title}</Text>
      </View>
    );
  }

  function renderCurrentScreen() {
    if (tab === 'Find Homes') return renderSearchScreen();
    if (tab === 'Map') return renderMapScreen();
    if (tab === 'My Home') return renderMyHome();
    if (tab === 'For You') return renderPlaceholder('For You');
    return renderPlaceholder('Saved');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.main}>{renderCurrentScreen()}</View>

      <View style={styles.bottomBar}>
        <TabItem label="Find Homes" icon="⌕" active={tab === 'Find Homes'} onPress={() => setTab('Find Homes')} />
        <TabItem label="For You" icon="⌂" active={tab === 'For You'} onPress={() => setTab('For You')} />
        <TabItem label="Saved" icon="♡" active={tab === 'Saved'} onPress={() => setTab('Saved')} />
        <TabItem label="My Home" icon="⌂" active={tab === 'My Home'} onPress={() => setTab('My Home')} />
        <TabItem label="Map" icon="◎" active={tab === 'Map'} onPress={() => setTab('Map')} />
      </View>

      <Modal visible={showModeMenu} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.menuCard}>
            <OptionRow
              label="For sale"
              selected={searchMode === 'buy'}
              onPress={() => {
                setSearchMode('buy');
                setShowModeMenu(false);
              }}
            />
            <OptionRow
              label="For rent"
              selected={searchMode === 'rent'}
              onPress={() => {
                setSearchMode('rent');
                setShowModeMenu(false);
              }}
            />
            <TouchableOpacity
              style={styles.optionRow}
              onPress={() => {
                setShowModeMenu(false);
                openInterest('sell', { type: 'sell' });
              }}
            >
              <Text style={styles.optionText}>Sell my home</Text>
              <Text style={styles.optionText}>›</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showPropertyTypeMenu} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.menuCard}>
            {PROPERTY_TYPE_OPTIONS.map((opt) => (
              <OptionRow
                key={opt.label}
                label={opt.label}
                selected={propertyType === opt.value}
                onPress={() => {
                  setPropertyType(opt.value);
                  setShowPropertyTypeMenu(false);
                }}
              />
            ))}
          </View>
        </View>
      </Modal>

      <Modal visible={showCityMenu} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.sheetCard}>
            <Text style={styles.sheetTitle}>City</Text>
            <ScrollView>
              {CITY_OPTIONS.map((city) => (
                <OptionRow
                  key={city}
                  label={city}
                  selected={selectedCity === city}
                  onPress={() => {
                    setSelectedCity(city);
                    setSelectedMiniCity('');
                    setShowCityMenu(false);
                    setShowSubCityMenu(true);
                  }}
                />
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showSubCityMenu} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.sheetCard}>
            <Text style={styles.sheetTitle}>{selectedCity} Sub Cities</Text>
            <ScrollView>
              <OptionRow
                label="All sub cities"
                selected={selectedMiniCity === ''}
                onPress={() => {
                  setSelectedMiniCity('');
                  setShowSubCityMenu(false);
                }}
              />
              {subCities.map((mini) => (
                <OptionRow
                  key={mini}
                  label={mini}
                  selected={selectedMiniCity === mini}
                  onPress={() => {
                    setSelectedMiniCity(mini);
                    setShowSubCityMenu(false);
                  }}
                />
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showAuthModal} animationType="slide">
        <SafeAreaView style={styles.authScreen}>
          <View style={styles.authHeaderRow}>
            <Text style={styles.sheetTitle}>Login</Text>
            <TouchableOpacity onPress={() => setShowAuthModal(false)} style={styles.authCloseBtn}>
              <Text style={styles.authCloseText}>✕</Text>
            </TouchableOpacity>
          </View>
          <TextInput value={phone} onChangeText={setPhone} placeholder="+251911111111" style={styles.input} />
          <View style={styles.roleRow}>
            {['buyer', 'seller', 'agent'].map((role) => (
              <TouchableOpacity
                key={role}
                style={[styles.rolePill, authRole === role && styles.rolePillActive]}
                onPress={() => setAuthRole(role)}
              >
                <Text style={[styles.rolePillText, authRole === role && styles.rolePillTextActive]}>
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={styles.applyBtn} onPress={requestOtp}>
            <Text style={styles.applyText}>Request OTP</Text>
          </TouchableOpacity>
          <TextInput value={otp} onChangeText={setOtp} placeholder="Enter OTP" style={styles.input} />
          <TouchableOpacity style={styles.applyBtn} onPress={verifyOtp}>
            <Text style={styles.applyText}>Verify OTP</Text>
          </TouchableOpacity>
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        </SafeAreaView>
      </Modal>

      <Modal visible={showLeadModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.sheetCard}>
            <Text style={styles.sheetTitle}>Tell us about your interest</Text>
            <Text style={styles.intentHint}>Intent: {leadIntent}</Text>
            <TextInput value={leadPhone} onChangeText={setLeadPhone} placeholder="+251911223344" style={styles.input} />
            <TextInput value={leadEmail} onChangeText={setLeadEmail} placeholder="email@example.com" style={styles.input} />
            <TouchableOpacity style={styles.applyBtn} onPress={submitInterest}>
              <Text style={styles.applyText}>Continue</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.applyBtn, styles.cancelBtn]}
              onPress={() => {
                setShowLeadModal(false);
                setPendingAction(null);
              }}
            >
              <Text style={styles.applyText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showDetailModal} animationType="slide">
        <SafeAreaView style={styles.detailScreen}>
          <View style={styles.detailTopActionsRow}>
            <TouchableOpacity style={styles.floatBtn} onPress={() => setShowDetailModal(false)}>
              <Text style={styles.floatBtnText}>‹</Text>
            </TouchableOpacity>
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity style={styles.floatBtn}><Text style={styles.floatBtnText}>↗</Text></TouchableOpacity>
              <TouchableOpacity style={styles.floatBtn}><Text style={styles.floatBtnText}>♡</Text></TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: 280 }}>
            {getImages(detailProperty).map((img, idx) => (
              <Image key={`${img}-${idx}`} source={{ uri: img }} style={styles.detailImage} />
            ))}
          </ScrollView>

          {detailProperty ? (
            <View style={styles.detailBottomCard}>
              <View style={styles.detailInfoRow}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.detailPrice}>{formatPrice(detailProperty.price)}</Text>
                  <Text style={styles.detailMeta}>{listingMeta(detailProperty)}</Text>
                  <Text style={styles.detailAddr}>{listingAddress(detailProperty)}</Text>
                </View>
                <View style={styles.detailMiniMapWrap}>
                  <MapView
                    style={styles.detailMiniMap}
                    pointerEvents="none"
                    initialRegion={{ ...getCoordinates(detailProperty, 0), latitudeDelta: 0.02, longitudeDelta: 0.02 }}
                    region={{ ...getCoordinates(detailProperty, 0), latitudeDelta: 0.02, longitudeDelta: 0.02 }}
                  >
                    <Marker coordinate={getCoordinates(detailProperty, 0)} pinColor="#dc2626" />
                  </MapView>
                </View>
              </View>

              <View style={styles.detailButtonRow}>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={() => {
                    setShowDetailModal(false);
                    contactAgent(detailProperty);
                  }}
                >
                  <Text style={styles.secondaryBtnText}>Contact agent</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => {
                    setShowDetailModal(false);
                    openVisitRequest(detailProperty);
                  }}
                >
                  <Text style={styles.primaryBtnText}>Request showing</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </SafeAreaView>
      </Modal>

      <Modal visible={showVisitModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.sheetCard}>
            <Text style={styles.sheetTitle}>Request Visit</Text>
            <TouchableOpacity style={styles.input} onPress={openDatePicker} activeOpacity={0.8}>
              <Text style={visitDate ? styles.pickerValueText : styles.pickerPlaceholderText}>
                {visitDate || 'Date (YYYY-MM-DD)'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.input} onPress={openTimePicker} activeOpacity={0.8}>
              <Text style={visitTime ? styles.pickerValueText : styles.pickerPlaceholderText}>
                {visitTime || 'Time (HH:MM)'}
              </Text>
            </TouchableOpacity>
            <TextInput value={visitNotes} onChangeText={setVisitNotes} placeholder="Notes" style={styles.input} />
            <TouchableOpacity style={styles.applyBtn} onPress={submitVisitRequest}>
              <Text style={styles.applyText}>Submit Visit Request</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showDatePicker} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.pickerCard}>
            <Text style={styles.sheetTitle}>Choose Date</Text>
            <DateTimePicker
              value={tempDateValue}
              mode="date"
              display="default"
              onChange={(_event, selectedDate) => {
                if (selectedDate) setTempDateValue(selectedDate);
              }}
            />
            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => {
                setVisitDate(formatVisitDate(tempDateValue));
                setShowDatePicker(false);
              }}
            >
              <Text style={styles.applyText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showTimePicker} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.pickerCard}>
            <Text style={styles.sheetTitle}>Choose Time</Text>
            <DateTimePicker
              value={tempTimeValue}
              mode="time"
              display="default"
              onChange={(_event, selectedTime) => {
                if (selectedTime) setTempTimeValue(selectedTime);
              }}
            />
            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => {
                setVisitTime(formatVisitTime(tempTimeValue));
                setShowTimePicker(false);
              }}
            >
              <Text style={styles.applyText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showChatModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.sheetCard}>
            <Text style={styles.sheetTitle}>Chat</Text>
            <FlatList
              data={chatMessages}
              keyExtractor={(msg) => msg._id}
              style={{ maxHeight: 240 }}
              renderItem={({ item }) => <Text style={styles.chatLine}>{item.senderId?.phone || 'User'}: {item.text}</Text>}
            />
            <TextInput value={chatText} onChangeText={setChatText} placeholder="Type message" style={styles.input} />
            <TouchableOpacity style={styles.applyBtn} onPress={sendChatMessage}>
              <Text style={styles.applyText}>Send</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={visitSubmitted} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.menuCard}>
            <Text style={styles.sheetTitle}>Submitted</Text>
            <Text style={styles.metaText}>Your visit request has been sent.</Text>
            <TouchableOpacity style={styles.applyBtn} onPress={() => setVisitSubmitted(false)}>
              <Text style={styles.applyText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {!token ? (
        <TouchableOpacity style={styles.loginFab} onPress={() => setShowAuthModal(true)}>
          <Text style={styles.loginFabText}>Login</Text>
        </TouchableOpacity>
      ) : user ? (
        <View style={styles.userChip}><Text style={styles.userChipText}>{user.phone}</Text></View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f7f7f8' },
  main: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  authScreen: { flex: 1, backgroundColor: '#f7f7f8', paddingHorizontal: 16, paddingTop: 10 },
  authHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  authCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff'
  },
  authCloseText: { fontSize: 16, color: '#111827', fontWeight: '700' },

  searchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  searchBar: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 24,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginRight: 8
  },
  searchIcon: { fontSize: 16, color: '#6b7280', marginRight: 8 },
  searchInput: { flex: 1, fontSize: 16, color: '#111827' },
  gearBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center'
  },
  gearText: { fontSize: 16, color: '#111827' },

  dropRow: { paddingBottom: 8 },
  dropBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingHorizontal: 12,
    marginRight: 8
  },
  dropText: { fontSize: 13, color: '#111827', fontWeight: '700', marginRight: 6 },
  dropArrow: { fontSize: 12, color: '#6b7280' },

  countText: { fontSize: 12, color: '#374151', marginBottom: 6 },
  recommendedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 10,
    marginBottom: 8
  },
  recommendedIcon: { fontSize: 16, color: '#0f766e', marginRight: 6 },
  recommendedText: { fontSize: 17, fontWeight: '800', color: '#0f766e' },

  notice: { color: '#16a34a', marginBottom: 6, fontWeight: '600' },
  error: { color: '#b91c1c', marginBottom: 6 },

  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ececec',
    overflow: 'hidden',
    marginBottom: 12
  },
  cardImageWrap: { position: 'relative' },
  cardImage: { width: '100%', height: 220 },
  tagRow: { position: 'absolute', left: 10, top: 10, flexDirection: 'row' },
  tagPrimary: {
    backgroundColor: '#e11d48',
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
    overflow: 'hidden'
  },
  tagSecondary: {
    backgroundColor: '#7c3aed',
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    overflow: 'hidden'
  },
  heartBtn: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffffee',
    alignItems: 'center',
    justifyContent: 'center'
  },
  heartText: { fontSize: 22, color: '#111827' },
  cardBody: { padding: 12 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceText: { fontSize: 32, fontWeight: '900', color: '#111827' },
  shareText: { fontSize: 24, color: '#111827' },
  metaText: { marginTop: 2, fontSize: 13, color: '#111827' },
  addressText: { marginTop: 4, fontSize: 13, color: '#374151' },

  emptyCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#111827' },
  emptySub: { marginTop: 6, fontSize: 13, color: '#4b5563' },

  mapScreen: { flex: 1, borderRadius: 14, overflow: 'hidden' },
  map: { flex: 1 },
  mapInfoCard: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 10
  },
  mapInfoPrice: { fontSize: 16, fontWeight: '800', color: '#111827' },
  mapInfoAddress: { marginTop: 4, fontSize: 13, color: '#374151' },

  simpleScreen: { flex: 1, paddingTop: 8 },
  sellCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16
  },
  sellTitle: { fontSize: 22, fontWeight: '800', color: '#111827' },
  sellSub: { marginTop: 6, color: '#4b5563', fontSize: 14 },
  placeholderTitle: { fontSize: 22, fontWeight: '800', color: '#111827' },

  bottomBar: {
    height: 74,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around'
  },
  tabItem: { alignItems: 'center' },
  tabIcon: { color: '#6b7280', fontSize: 18 },
  tabLabel: { color: '#6b7280', fontSize: 10, marginTop: 2 },
  tabActive: { color: '#dc2626', fontWeight: '800' },

  modalOverlay: {
    flex: 1,
    backgroundColor: '#00000066',
    justifyContent: 'flex-end'
  },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    marginHorizontal: 16,
    marginBottom: 20,
    padding: 12
  },
  sheetCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    maxHeight: '92%'
  },
  sheetTitle: { fontSize: 28, fontWeight: '900', color: '#111827', marginBottom: 10 },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10
  },
  optionText: { fontSize: 18, color: '#111827' },
  optionRadio: { fontSize: 20, color: '#111827' },
  applyBtn: {
    marginTop: 10,
    backgroundColor: '#111827',
    borderRadius: 24,
    paddingVertical: 12,
    alignItems: 'center'
  },
  applyText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  cancelBtn: {
    backgroundColor: '#6b7280'
  },
  intentHint: {
    marginBottom: 8,
    color: '#374151',
    fontSize: 14,
    fontWeight: '700'
  },

  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
    marginBottom: 8
  },
  pickerValueText: { fontSize: 16, color: '#111827' },
  pickerPlaceholderText: { fontSize: 16, color: '#9ca3af' },
  pickerCard: {
    width: '90%',
    maxWidth: 380,
    alignSelf: 'center',
    marginBottom: 120,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16
  },
  roleRow: { flexDirection: 'row', marginBottom: 8 },
  rolePill: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginRight: 8
  },
  rolePillActive: { backgroundColor: '#0f172a', borderColor: '#0f172a' },
  rolePillText: { color: '#111827', fontWeight: '700' },
  rolePillTextActive: { color: '#fff' },

  detailScreen: { flex: 1, backgroundColor: '#000' },
  detailTopActionsRow: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    zIndex: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  floatBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffffee',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8
  },
  floatBtnText: { fontSize: 22, color: '#111827' },
  detailImage: { width: '100%', height: 300, marginBottom: 2 },
  detailBottomCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    borderRadius: 20,
    backgroundColor: '#fff',
    padding: 14
  },
  detailInfoRow: { flexDirection: 'row', alignItems: 'flex-start' },
  detailPrice: { fontSize: 42, fontWeight: '900', color: '#111827' },
  detailMeta: { marginTop: 4, fontSize: 17, color: '#111827', fontWeight: '700' },
  detailAddr: { marginTop: 6, fontSize: 16, color: '#374151' },
  detailMiniMapWrap: {
    width: 84,
    height: 84,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb'
  },
  detailMiniMap: { width: '100%', height: '100%' },
  detailButtonRow: { marginTop: 14, flexDirection: 'row' },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 28,
    paddingVertical: 11,
    alignItems: 'center',
    marginRight: 8
  },
  secondaryBtnText: { color: '#111827', fontWeight: '800', fontSize: 18 },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#e11d48',
    borderRadius: 28,
    paddingVertical: 11,
    alignItems: 'center'
  },
  primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 18 },

  chatLine: { fontSize: 14, color: '#111827', marginBottom: 6 },

  loginFab: {
    position: 'absolute',
    right: 14,
    bottom: 90,
    backgroundColor: '#111827',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  loginFabText: { color: '#fff', fontWeight: '800' },
  userChip: {
    position: 'absolute',
    right: 14,
    bottom: 90,
    backgroundColor: '#ecfeff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  userChipText: { color: '#0f172a', fontWeight: '700', fontSize: 12 }
});
