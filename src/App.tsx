import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Search,
  SlidersHorizontal,
  Plus,
  Images,
  Settings,
  LogOut,
  Cloud,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  AvailabilityStatus,
  BAG_CATEGORIES,
  BagCategory,
  BagFormValues,
  BagItem,
  StudioProfile,
  VisibilityMode,
} from './types/catalog';
import { DEFAULT_STUDIO_PROFILE, HERO_ATELIER_IMAGE } from './data/starterBags';
import { USER_COLLECTION_BAGS } from './data/userCollection';
import { TopBar } from './components/TopBar';
import { BagCard } from './components/BagCard';
import { BagDetailModal } from './components/BagDetailModal';
import { ShortlistDrawer } from './components/ShortlistDrawer';
import { BagFormModal } from './components/BagFormModal';
import { BatchUploadModal } from './components/BatchUploadModal';
import { StudioSettingsModal } from './components/StudioSettingsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { formatPrice } from './utils/imageProcessor';

type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';
type ScopeMode = 'all-mine' | 'public' | 'private';

const LOCAL_BAGS_KEY = 'jaksons_leather_catalog_v2';
const LOCAL_PROFILE_KEY = 'jaksons_leather_profile_v2';

function readLocalBags(): BagItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_BAGS_KEY);
    if (raw === null) {
      return USER_COLLECTION_BAGS;
    }
    return JSON.parse(raw) as BagItem[];
  } catch {
    return USER_COLLECTION_BAGS;
  }
}

function writeLocalBags(bags: BagItem[]) {
  try {
    localStorage.setItem(LOCAL_BAGS_KEY, JSON.stringify(bags));
  } catch {
    // ignore quota error
  }
}

function readLocalProfile(): Omit<StudioProfile, 'ownerId'> {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
    return raw
      ? { ...DEFAULT_STUDIO_PROFILE, ...(JSON.parse(raw) as Partial<StudioProfile>) }
      : DEFAULT_STUDIO_PROFILE;
  } catch {
    return DEFAULT_STUDIO_PROFILE;
  }
}

function CatalogApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [cloudBags, setCloudBags] = useState<BagItem[]>([]);
  const [localBags, setLocalBags] = useState<BagItem[]>(() => readLocalBags());
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [studioProfile, setStudioProfile] = useState<Omit<StudioProfile, 'ownerId'>>(
    () => readLocalProfile()
  );
  const [hasStudioDoc, setHasStudioDoc] = useState(false);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<'All' | BagCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [scopeMode, setScopeMode] = useState<ScopeMode>('all-mine');

  // Modals & Drawers
  const [activeBag, setActiveBag] = useState<BagItem | null>(null);
  const [editingBag, setEditingBag] = useState<BagItem | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [showStudioModal, setShowStudioModal] = useState(false);
  const [shortlistIds, setShortlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('corvo_shortlist_ids');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [shortlistOpen, setShortlistOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('corvo_shortlist_ids', JSON.stringify(shortlistIds));
    } catch {
      // ignore
    }
  }, [shortlistIds]);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadCloudCatalog = async (currentUser: User) => {
    setLoadingCatalog(true);
    try {
      const bagsQuery = query(
        collection(db, 'bags'),
        where('ownerId', '==', currentUser.uid),
        limit(50)
      );
      const snap = await getDocs(bagsQuery);

      if (snap.empty) {
        // Seed the user's current local collection (including their 15 listed bags) into Firestore once
        const initialLocal = readLocalBags();
        if (initialLocal.length > 0) {
          const batch = writeBatch(db);
          initialLocal.forEach((item) => {
            const ref = doc(db, 'bags', item.id);
            batch.set(ref, {
              ownerId: currentUser.uid,
              name: item.name,
              sku: item.sku,
              category: item.category,
              leatherType: item.leatherType,
              colorName: item.colorName,
              colorHex: item.colorHex,
              price: item.price,
              dimensions: item.dimensions,
              weight: item.weight,
              hardware: item.hardware,
              lining: item.lining,
              availability: item.availability,
              visibility: item.visibility,
              imageUrl: item.imageUrl,
              description: item.description,
              craftNotes: item.craftNotes,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
          writeLocalBags([]);
          setLocalBags([]);
          const seededSnap = await getDocs(bagsQuery);
          setCloudBags(
            seededSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<BagItem, 'id'>),
            }))
          );
        } else {
          setCloudBags([]);
        }
      } else {
        const items: BagItem[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BagItem, 'id'>),
        }));
        setCloudBags(items);
      }

      const studioRef = doc(db, 'studios', currentUser.uid);
      const studioSnap = await getDoc(studioRef);
      if (studioSnap.exists()) {
        const data = studioSnap.data() as StudioProfile;
        setStudioProfile({
          brandName: data.brandName,
          tagline: data.tagline,
          originCity: data.originCity,
          currency: data.currency,
          craftStatement: data.craftStatement,
          isPublic: data.isPublic,
        });
        setHasStudioDoc(true);
      } else {
        setHasStudioDoc(false);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'bags');
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    if (!authReady) return;
    if (user) {
      void loadCloudCatalog(user);
    } else {
      setCloudBags([]);
      setLocalBags(readLocalBags());
      setLoadingCatalog(false);
    }
  }, [authReady, user]);

  // Only show the user's own listed bags (never fake demo bags!)
  const activeCatalog = useMemo<BagItem[]>(() => {
    return user ? cloudBags : localBags;
  }, [user, cloudBags, localBags]);

  const filteredBags = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeCatalog.filter((bag) => {
      if (selectedCategory !== 'All' && bag.category !== selectedCategory) {
        return false;
      }
      if (scopeMode === 'public' && bag.visibility !== 'public') {
        return false;
      }
      if (scopeMode === 'private' && bag.visibility !== 'private') {
        return false;
      }
      if (q) {
        const haystack = `${bag.name} ${bag.sku} ${bag.leatherType} ${bag.colorName} ${bag.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortMode === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortMode === 'name-asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [activeCatalog, selectedCategory, searchQuery, sortMode, scopeMode]);

  const shortlistItems = useMemo(() => {
    const map = new Map(activeCatalog.map((b) => [b.id, b]));
    return shortlistIds
      .map((id) => map.get(id))
      .filter((item): item is BagItem => Boolean(item));
  }, [activeCatalog, shortlistIds]);

  const toggleShortlist = (bag: BagItem) => {
    setShortlistIds((prev) =>
      prev.includes(bag.id)
        ? prev.filter((id) => id !== bag.id)
        : [...prev, bag.id]
    );
  };

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Sign-in was interrupted.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice(msg);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSaveBag = async (values: BagFormValues, existingId?: string) => {
    const priceNum = Number(values.price);
    const baseData = {
      name: values.name,
      sku: values.sku,
      category: values.category,
      leatherType: values.leatherType,
      colorName: values.colorName,
      colorHex: values.colorHex,
      price: priceNum,
      dimensions: values.dimensions,
      weight: values.weight,
      hardware: values.hardware,
      lining: values.lining,
      availability: values.availability,
      visibility: values.visibility,
      imageUrl: values.imageUrl,
      description: values.description,
      craftNotes: values.craftNotes,
    };

    if (user) {
      if (existingId) {
        const ref = doc(db, 'bags', existingId);
        try {
          await updateDoc(ref, {
            ...baseData,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `bags/${existingId}`);
        }
      } else {
        const bagId = `bag_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const ref = doc(db, 'bags', bagId);
        try {
          await setDoc(ref, {
            ownerId: user.uid,
            ...baseData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `bags/${bagId}`);
        }
      }
      await loadCloudCatalog(user);
    } else {
      const next = [...localBags];
      if (existingId) {
        const idx = next.findIndex((b) => b.id === existingId);
        if (idx !== -1) {
          next[idx] = { ...next[idx], ...baseData };
        }
      } else {
        const bagId = `bag_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        next.unshift({
          id: bagId,
          ownerId: 'local',
          ...baseData,
        });
      }
      writeLocalBags(next);
      setLocalBags(next);
    }

    if (existingId && activeBag?.id === existingId) {
      setActiveBag(null);
    }
  };

  const handleSaveBatch = async (items: BagFormValues[]) => {
    if (user) {
      try {
        const batch = writeBatch(db);
        items.forEach((values, index) => {
          const bagId = `bag_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 5)}`;
          const ref = doc(db, 'bags', bagId);
          batch.set(ref, {
            ownerId: user.uid,
            name: values.name,
            sku: values.sku,
            category: values.category,
            leatherType: values.leatherType,
            colorName: values.colorName,
            colorHex: values.colorHex,
            price: Number(values.price),
            dimensions: values.dimensions,
            weight: values.weight,
            hardware: values.hardware,
            lining: values.lining,
            availability: values.availability,
            visibility: values.visibility,
            imageUrl: values.imageUrl,
            description: values.description,
            craftNotes: values.craftNotes,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
        await loadCloudCatalog(user);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'bags');
      }
    } else {
      const created: BagItem[] = items.map((values, index) => ({
        id: `bag_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 5)}`,
        ownerId: 'local',
        name: values.name,
        sku: values.sku,
        category: values.category,
        leatherType: values.leatherType,
        colorName: values.colorName,
        colorHex: values.colorHex,
        price: Number(values.price),
        dimensions: values.dimensions,
        weight: values.weight,
        hardware: values.hardware,
        lining: values.lining,
        availability: values.availability,
        visibility: values.visibility,
        imageUrl: values.imageUrl,
        description: values.description,
        craftNotes: values.craftNotes,
      }));
      const next = [...created, ...localBags];
      writeLocalBags(next);
      setLocalBags(next);
    }
  };

  const handleToggleVisibility = async (bag: BagItem) => {
    const nextVisibility: VisibilityMode =
      bag.visibility === 'public' ? 'private' : 'public';
    if (user) {
      try {
        await updateDoc(doc(db, 'bags', bag.id), {
          visibility: nextVisibility,
          updatedAt: serverTimestamp(),
        });
        await loadCloudCatalog(user);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `bags/${bag.id}`);
      }
    } else {
      const next = localBags.map((b) =>
        b.id === bag.id ? { ...b, visibility: nextVisibility } : b
      );
      writeLocalBags(next);
      setLocalBags(next);
    }
    setActiveBag((prev) =>
      prev && prev.id === bag.id ? { ...prev, visibility: nextVisibility } : prev
    );
  };

  const handleToggleArchive = async (bag: BagItem) => {
    const nextAvailability: AvailabilityStatus =
      bag.availability === 'Archived' ? 'In Stock' : 'Archived';
    if (user) {
      try {
        await updateDoc(doc(db, 'bags', bag.id), {
          availability: nextAvailability,
          updatedAt: serverTimestamp(),
        });
        await loadCloudCatalog(user);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `bags/${bag.id}`);
      }
    } else {
      const next = localBags.map((b) =>
        b.id === bag.id ? { ...b, availability: nextAvailability } : b
      );
      writeLocalBags(next);
      setLocalBags(next);
    }
    setActiveBag((prev) =>
      prev && prev.id === bag.id
        ? { ...prev, availability: nextAvailability }
        : prev
    );
  };

  const handleDeleteBag = async (bag: BagItem) => {
    if (user) {
      try {
        await deleteDoc(doc(db, 'bags', bag.id));
        setShortlistIds((prev) => prev.filter((id) => id !== bag.id));
        setActiveBag(null);
        await loadCloudCatalog(user);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `bags/${bag.id}`);
      }
    } else {
      const next = localBags.filter((b) => b.id !== bag.id);
      writeLocalBags(next);
      setLocalBags(next);
      setShortlistIds((prev) => prev.filter((id) => id !== bag.id));
      setActiveBag(null);
    }
  };

  const handleSaveStudioProfile = async (
    values: Omit<StudioProfile, 'ownerId'>
  ) => {
    if (user) {
      const ref = doc(db, 'studios', user.uid);
      try {
        if (hasStudioDoc) {
          await updateDoc(ref, {
            ...values,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: user.uid,
            ...values,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setStudioProfile(values);
        setHasStudioDoc(true);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `studios/${user.uid}`);
      }
    } else {
      try {
        localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(values));
      } catch {
        // ignore
      }
      setStudioProfile(values);
    }
  };

  const printItems = shortlistItems.length > 0 ? shortlistItems : filteredBags;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F9F8F6] text-[#1A1816]">
      <TopBar
        brandName={studioProfile.brandName}
        shortlistCount={shortlistItems.length}
        onOpenShortlist={() => setShortlistOpen(true)}
        onPrintLookbook={() => window.print()}
        onAddBag={() => {
          setEditingBag(null);
          setShowFormModal(true);
        }}
        onBulkUpload={() => setShowBatchModal(true)}
      />

      <main className="flex-1 no-print">
        {/* Hero Header */}
        <section className="border-b border-[#E4DFD7] bg-[#F9F8F6]">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-14">
            {authNotice && (
              <div
                role="alert"
                className="mb-6 px-4 py-3 bg-[#FBF3F1] border border-[#E6C9C3] text-xs text-[#6B271A] flex items-center justify-between"
              >
                <span>{authNotice}</span>
                <button
                  type="button"
                  onClick={() => setAuthNotice(null)}
                  className="underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between py-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-[#6B655E] mb-4">
                    {studioProfile.originCity || 'Personal Catalog'}
                  </p>
                  <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] font-semibold leading-[1.06] tracking-tight text-[#1A1816] text-balance mb-5">
                    {studioProfile.brandName}
                  </h1>
                  <p className="text-[15px] text-[#4E4841] leading-relaxed max-w-md">
                    {studioProfile.tagline}
                  </p>
                </div>

                <div className="pt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBag(null);
                      setShowFormModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>List a Bag</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowBatchModal(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-[#D8D1C7] text-[#1A1816] hover:border-[#3D2817] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Images className="w-4 h-4" aria-hidden="true" />
                    <span>Bulk Upload Photos</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="aspect-[4/3] lg:max-h-[460px] w-full overflow-hidden bg-[#EFECE5] border border-[#E4DFD7]">
                  <img
                    src={HERO_ATELIER_IMAGE}
                    alt="Jakson's Leather signature boutique handbag collection"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Collection Management & Grid */}
        <section id="collection" className="max-w-[1200px] mx-auto px-6 lg:px-8 py-12 lg:py-14">
          {/* Cloud Sync & Catalog Settings Bar */}
          <div className="mb-8 p-4 sm:p-5 bg-white border border-[#E4DFD7] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#6B655E]">
                {user ? `Cloud Synced · ${user.email}` : 'Local Browser Catalog'}
              </p>
              <p className="text-sm text-[#1A1816] mt-0.5 tabular-nums">
                {activeCatalog.length === 0
                  ? 'No bags listed yet — upload photos of your own collection below.'
                  : `${activeCatalog.length} ${activeCatalog.length === 1 ? 'bag' : 'bags'} listed in your catalog.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowStudioModal(true)}
                className="px-3.5 py-2 text-xs font-medium border border-[#D8D1C7] text-[#1A1816] hover:border-[#3D2817] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Catalog Settings</span>
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-3.5 py-2 text-xs font-medium text-[#5A5248] hover:text-[#1A1816] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={handleSignIn}
                  className="px-4 py-2 text-xs font-medium bg-[#F2EFE9] text-[#1A1816] hover:bg-[#E6E0D6] border border-[#D8D1C7] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isSigningIn ? 'Connecting...' : 'Sync with Google'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter & Search Bar */}
          {activeCatalog.length > 0 && (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E4DFD7]">
              <div
                role="tablist"
                aria-label="Filter bags by category"
                className="flex flex-wrap items-center gap-1.5"
              >
                {(['All', ...BAG_CATEGORIES] as const).map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#3D2817] text-[#F9F8F6]'
                          : 'bg-[#F2EFE9] text-[#4E4841] hover:text-[#1A1816] hover:bg-[#E8E2D8]'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 sm:w-56">
                  <Search
                    className="w-4 h-4 text-[#8A8279] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, leather, SKU..."
                    aria-label="Search leather bags"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
                  />
                </div>

                <select
                  value={scopeMode}
                  onChange={(e) => setScopeMode(e.target.value as ScopeMode)}
                  aria-label="Filter by visibility"
                  className="px-3 py-2 text-xs bg-white border border-[#D8D1C7] focus:outline-none focus:border-[#3D2817]"
                >
                  <option value="all-mine">All Listed</option>
                  <option value="public">Public Catalog</option>
                  <option value="private">Private Drafts</option>
                </select>

                <div className="inline-flex items-center gap-2 bg-white border border-[#D8D1C7] px-3 py-2">
                  <SlidersHorizontal
                    className="w-3.5 h-3.5 text-[#6B655E]"
                    aria-hidden="true"
                  />
                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    aria-label="Sort catalog"
                    className="text-xs bg-transparent focus:outline-none cursor-pointer"
                  >
                    <option value="featured">Newest Added</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="name-asc">Alphabetical (A–Z)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Product Grid or Clean Empty State */}
          {loadingCatalog ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 pt-8">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-[#E4DFD7] animate-pulse"
                >
                  <div className="aspect-[4/3] bg-[#EFECE5]" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-1/3 bg-[#EFECE5]" />
                    <div className="h-4 w-2/3 bg-[#EFECE5]" />
                    <div className="h-3 w-1/2 bg-[#EFECE5]" />
                  </div>
                </div>
              ))}
            </div>
          ) : activeCatalog.length === 0 ? (
            <div className="py-20 px-6 border border-dashed border-[#C7BFB3] bg-white text-center">
              <h2 className="font-serif text-3xl font-semibold text-[#1A1816] mb-3">
                Add your leather bags to begin
              </h2>
              <p className="text-sm text-[#6B655E] max-w-md mx-auto mb-8 leading-relaxed">
                Upload photos of your own leather bags one by one, or bulk-select up to 12 photos from your device to create your catalog in seconds.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBag(null);
                    setShowFormModal(true);
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#3D2817] text-[#F9F8F6] hover:bg-[#2A1B0F] cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>List Your First Bag</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBatchModal(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium border border-[#D8D1C7] text-[#1A1816] hover:border-[#3D2817] cursor-pointer"
                >
                  <Images className="w-4 h-4" aria-hidden="true" />
                  <span>Bulk Upload Photos</span>
                </button>
              </div>
            </div>
          ) : filteredBags.length === 0 ? (
            <div className="py-16 text-center border border-[#E4DFD7] bg-white mt-8 px-6">
              <h2 className="font-serif text-2xl font-semibold text-[#1A1816] mb-2">
                No bags match these filters
              </h2>
              <p className="text-sm text-[#6B655E] mb-5">
                Clear your search or select All categories to view your collection.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                  setScopeMode('all-mine');
                }}
                className="px-5 py-2.5 text-xs font-medium border border-[#D8D1C7] text-[#1A1816] hover:border-[#3D2817] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 pt-8">
              {filteredBags.map((bag) => (
                <BagCard
                  key={bag.id}
                  bag={bag}
                  currency={studioProfile.currency}
                  inShortlist={shortlistIds.includes(bag.id)}
                  onSelect={(item) => setActiveBag(item)}
                  onToggleShortlist={toggleShortlist}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E4DFD7] bg-[#F9F8F6] no-print">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B655E]">
          <div>
            <span className="font-serif text-base font-semibold text-[#1A1816] mr-3">
              {studioProfile.brandName}
            </span>
            {studioProfile.originCity && <span>{studioProfile.originCity}</span>}
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => window.print()}
              className="hover:text-[#1A1816] hover:underline underline-offset-4 cursor-pointer"
            >
              Print Line Sheet
            </button>
            <button
              type="button"
              onClick={() => setShortlistOpen(true)}
              className="hover:text-[#1A1816] hover:underline underline-offset-4 cursor-pointer"
            >
              Shortlist ({shortlistItems.length})
            </button>
          </div>
        </div>
      </footer>

      {/* Printable Line Sheet View */}
      <section className="hidden print:block p-8 bg-white text-[#1A1816]">
        <div className="border-b border-[#1A1816] pb-4 mb-6 flex items-baseline justify-between">
          <div>
            <h1 className="font-serif text-3xl font-semibold">
              {studioProfile.brandName} — Catalog Sheet
            </h1>
            <p className="text-xs text-[#5A5248] mt-1">
              {studioProfile.originCity} · {printItems.length} Listed Bags
            </p>
          </div>
          <span className="text-xs font-mono">
            {new Date().toLocaleDateString()}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {printItems.map((bag) => (
            <div key={bag.id} className="border border-[#D8D1C7] p-4 break-inside-avoid">
              <div className="aspect-[4/3] bg-[#F2EFE9] mb-3 overflow-hidden">
                <img
                  src={bag.imageUrl}
                  alt={bag.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex justify-between items-baseline mb-1">
                <h2 className="font-serif text-xl font-semibold">{bag.name}</h2>
                <span className="text-sm font-medium tabular-nums">
                  {formatPrice(bag.price, studioProfile.currency)}
                </span>
              </div>
              <p className="text-xs text-[#5A5248] mb-2">
                {bag.sku} · {bag.category}
                {bag.colorName ? ` · ${bag.colorName}` : ''} · {bag.availability}
              </p>
              {(bag.leatherType || bag.dimensions) && (
                <p className="text-xs text-[#3E3933] leading-relaxed">
                  {[bag.leatherType, bag.dimensions, bag.hardware]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Modals & Drawers */}
      {activeBag && (
        <BagDetailModal
          bag={activeBag}
          currency={studioProfile.currency}
          canManage={!user || activeBag.ownerId === user.uid}
          inShortlist={shortlistIds.includes(activeBag.id)}
          onClose={() => setActiveBag(null)}
          onToggleShortlist={toggleShortlist}
          onEdit={(bag) => {
            setActiveBag(null);
            setEditingBag(bag);
            setShowFormModal(true);
          }}
          onToggleVisibility={handleToggleVisibility}
          onToggleArchive={handleToggleArchive}
          onDelete={handleDeleteBag}
        />
      )}

      {showFormModal && (
        <BagFormModal
          initialBag={editingBag}
          currency={studioProfile.currency}
          onClose={() => {
            setShowFormModal(false);
            setEditingBag(null);
          }}
          onSave={handleSaveBag}
        />
      )}

      {showBatchModal && (
        <BatchUploadModal
          currency={studioProfile.currency}
          onClose={() => setShowBatchModal(false)}
          onSaveBatch={handleSaveBatch}
        />
      )}

      {showStudioModal && (
        <StudioSettingsModal
          profile={studioProfile}
          onClose={() => setShowStudioModal(false)}
          onSave={handleSaveStudioProfile}
        />
      )}

      <ShortlistDrawer
        open={shortlistOpen}
        items={shortlistItems}
        currency={studioProfile.currency}
        brandName={studioProfile.brandName}
        onClose={() => setShortlistOpen(false)}
        onRemove={(id) =>
          setShortlistIds((prev) => prev.filter((item) => item !== id))
        }
        onClear={() => setShortlistIds([])}
        onPrint={() => window.print()}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CatalogApp />
    </ErrorBoundary>
  );
}
