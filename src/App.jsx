import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Bell,
  Newspaper,
  Calendar,
  MessageSquareWarning,
  Images,
  Search,
  Share2,
  Link2,
  Check,
  Plus,
  Trash2,
  Edit3,
  Download,
  Image as ImageIcon,
  ShieldCheck,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  Printer,
  MapPin,
  Phone,
  Sparkles,
  FolderPlus,
  Upload,
  Eye,
} from 'lucide-react';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://woafxeeplynmgsovbqr.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvYWZ4ZWVwbHlubWdzb3ZicXIiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTc2MDU1NDY5MCwiZXhwIjoyMDc2MTMwNjkwfQ.1h0L3g0tQ9f8K3p0v0b0X3j8P5u9H6v2L1m4N7q8R0s';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const VILLAGE_NAME = 'Thôn An Sơn';
const VILLAGE_FULL_ADDRESS = 'Thôn An Sơn, xã Cam Lộ, tỉnh Quảng Trị';
const VILLAGE_HALL_NAME = 'Nhà văn hóa trung tâm thôn An Sơn';
const CONTACT_PHONE = '0399985230';
const CULTURAL_HOUSE_MAP_QUERY =
  'PXW3+4CH Nhà Văn Hóa Thôn An Sơn, Phường An, Cam Lộ, Quảng Trị';
const CULTURAL_HOUSE_MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  CULTURAL_HOUSE_MAP_QUERY
)}`;

const DEFAULT_BG_IMAGE =
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=70';

const NEWS_ITEMS_PER_SECTION = 5;

const formatDateVi = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatDateTimeVi = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const isPublishedNow = (item) => {
  if (!item) return false;
  if (item.publish_at_ms) {
    return Number(item.publish_at_ms) <= Date.now();
  }
  if (item.publish_at) {
    const ms = new Date(item.publish_at).getTime();
    if (!Number.isNaN(ms)) return ms <= Date.now();
  }
  return true;
};

const buildShareUrl = (type, id) => {
  const origin = window.location.origin;
  if (!id) return `${origin}/`;
  return `${origin}/api/share?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`;
};

const extractStoragePath = (urlOrPath, bucketName) => {
  if (!urlOrPath) return '';
  const str = String(urlOrPath).trim();
  const marker = `/public/${bucketName}/`;
  const idx = str.indexOf(marker);
  if (idx !== -1) {
    return decodeURIComponent(str.slice(idx + marker.length).split('?')[0]);
  }
  const altMarker = `/${bucketName}/`;
  const altIdx = str.indexOf(altMarker);
  if (altIdx !== -1) {
    return decodeURIComponent(str.slice(altIdx + altMarker.length).split('?')[0]);
  }
  if (!/^https?:\/\//i.test(str)) {
    return str.replace(/^\/+/, '');
  }
  return '';
};

const downloadImageFile = async (imageUrl, fileName = 'anh-thon-an-son.jpg') => {
  if (!imageUrl) return;
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) throw new Error('Network response not ok');
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
  } catch (_) {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
};

export default function App() {
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'announcements' | 'news' | 'schedules' | 'library' | 'feedback' | 'admin'
  const [fontSizeMode, setFontSizeMode] = useState('normal'); // 'normal' | 'large'
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // Dữ liệu nội dung thôn
  const [announcements, setAnnouncements] = useState([]);
  const [newsList, setNewsList] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);

  // Thư viện số (không giới hạn album ảnh)
  const [albums, setAlbums] = useState([]);
  const [albumPhotos, setAlbumPhotos] = useState([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState(null);
  const [lightboxState, setLightboxState] = useState({
    open: false,
    photos: [],
    index: 0,
  });

  // Ảnh nền giao diện
  const [bgImageUrl, setBgImageUrl] = useState(DEFAULT_BG_IMAGE);
  const [bgInputUrl, setBgInputUrl] = useState(DEFAULT_BG_IMAGE);
  const [bgOverlayOpacity, setBgOverlayOpacity] = useState(0.86);
  const [savingBg, setSavingBg] = useState(false);

  // Chi tiết bài viết & phân cụm tin tức
  const [selectedPost, setSelectedPost] = useState(null);
  const [showAllHomeNews, setShowAllHomeNews] = useState(false);
  const [homeNewsSectionIndex, setHomeNewsSectionIndex] = useState(0);
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);

  // Đăng nhập & quản trị
  const [session, setSession] = useState(null);
  const [adminTab, setAdminTab] = useState('library'); // 'library' | 'appearance' | 'posts' | 'feedbacks'
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Form tạo / sửa Album Thư viện số
  const [newAlbumTitle, setNewAlbumTitle] = useState('');
  const [newAlbumDesc, setNewAlbumDesc] = useState('');
  const [newAlbumCoverFile, setNewAlbumCoverFile] = useState(null);
  const [editingAlbumId, setEditingAlbumId] = useState(null);
  const [editAlbumTitle, setEditAlbumTitle] = useState('');
  const [editAlbumDesc, setEditAlbumDesc] = useState('');
  const [albumBusy, setAlbumBusy] = useState(false);

  // Form tải ảnh vào Album Thư viện số
  const [targetAlbumId, setTargetAlbumId] = useState('');
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  // Form tạo bài đăng nhanh (Thông báo / Tin tức / Lịch sinh hoạt)
  const [postCategory, setPostCategory] = useState('news'); // 'announcements' | 'news' | 'schedules'
  const [postTitle, setPostTitle] = useState('');
  const [postSummary, setPostSummary] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postImageFile, setPostImageFile] = useState(null);
  const [postScheduleDate, setPostScheduleDate] = useState('');
  const [postScheduleLocation, setPostScheduleLocation] = useState(VILLAGE_HALL_NAME);
  const [submittingPost, setSubmittingPost] = useState(false);

  // Form phản ánh / góp ý của người dân
  const [fbSenderName, setFbSenderName] = useState('');
  const [fbPhone, setFbPhone] = useState('');
  const [fbTitle, setFbTitle] = useState('');
  const [fbContent, setFbContent] = useState('');
  const [fbFile, setFbFile] = useState(null);
  const [submittingFb, setSubmittingFb] = useState(false);

  const bgFileInputRef = useRef(null);

  const notify = (msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  // Áp dụng cỡ chữ lớn/nhỏ cho html[data-font-size]
  useEffect(() => {
    document.documentElement.setAttribute('data-font-size', fontSizeMode);
  }, [fontSizeMode]);

  // Theo dõi phiên đăng nhập quản trị
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session || null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
    });
    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // Tải toàn bộ dữ liệu ban đầu
  const fetchAllData = async () => {
    try {
      const [annRes, newsRes, schRes, fbRes, albRes, photoRes, setRes] =
        await Promise.all([
          supabase.from('announcements').select('*').order('created_at', { ascending: false }),
          supabase.from('news').select('*').order('created_at', { ascending: false }),
          supabase.from('schedules').select('*').order('created_at', { ascending: false }),
          supabase.from('feedbacks').select('*').order('created_at', { ascending: false }),
          supabase.from('digital_albums').select('*').order('created_at', { ascending: false }),
          supabase.from('digital_album_photos').select('*').order('created_at', { ascending: false }),
          supabase.from('site_settings').select('*'),
        ]);

      if (!annRes.error && annRes.data) setAnnouncements(annRes.data);
      if (!newsRes.error && newsRes.data) setNewsList(newsRes.data);
      if (!schRes.error && schRes.data) setSchedules(schRes.data);
      if (!fbRes.error && fbRes.data) setFeedbacks(fbRes.data);

      if (!albRes.error && albRes.data) {
        setAlbums(albRes.data);
        if (albRes.data.length > 0) {
          setSelectedAlbumId((prev) => prev || albRes.data[0].id);
          setTargetAlbumId((prev) => prev || albRes.data[0].id);
        }
      }
      if (!photoRes.error && photoRes.data) {
        setAlbumPhotos(photoRes.data);
      }

      if (!setRes.error && setRes.data && setRes.data.length > 0) {
        const bgRow = setRes.data.find((r) => r.key === 'background_image_url');
        const opRow = setRes.data.find((r) => r.key === 'background_overlay_opacity');
        if (bgRow && bgRow.value) {
          setBgImageUrl(bgRow.value);
          setBgInputUrl(bgRow.value);
        }
        if (opRow && opRow.value) {
          const parsed = Number(opRow.value);
          if (!Number.isNaN(parsed) && parsed >= 0.3 && parsed <= 0.96) {
            setBgOverlayOpacity(parsed);
          }
        }
      }
    } catch (_) {
      // Giữ trạng thái an toàn nếu mạng tạm gián đoạn
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Mở thẳng bài viết khi người dùng bấm vào link chia sẻ (?post=...)
  const allPublishedItems = useMemo(() => {
    const pubAnn = announcements.filter(isPublishedNow).map((x) => ({ ...x, _type: 'announcements' }));
    const pubNews = newsList.filter(isPublishedNow).map((x) => ({ ...x, _type: 'news' }));
    const pubSch = schedules.filter(isPublishedNow).map((x) => ({ ...x, _type: 'schedules' }));
    return [...pubAnn, ...pubNews, ...pubSch];
  }, [announcements, newsList, schedules]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const postId = params.get('post');
    if (postId && allPublishedItems.length > 0) {
      const found = allPublishedItems.find((item) => String(item.id) === String(postId));
      if (found) {
        setSelectedPost(found);
      }
    }
  }, [allPublishedItems]);

  // Danh sách đã lọc theo từ khóa tìm kiếm
  const q = searchQuery.trim().toLowerCase();

  const publishedAnnouncements = useMemo(() => {
    const list = announcements.filter(isPublishedNow);
    if (!q) return list;
    return list.filter(
      (i) =>
        String(i.title || '').toLowerCase().includes(q) ||
        String(i.content || i.summary || '').toLowerCase().includes(q)
    );
  }, [announcements, q]);

  const allPublishedNews = useMemo(() => {
    const list = newsList.filter(isPublishedNow);
    if (!q) return list;
    return list.filter(
      (i) =>
        String(i.title || '').toLowerCase().includes(q) ||
        String(i.summary || i.content || '').toLowerCase().includes(q)
    );
  }, [newsList, q]);

  const publishedSchedules = useMemo(() => {
    const list = schedules.filter(isPublishedNow);
    if (!q) return list;
    return list.filter(
      (i) =>
        String(i.title || '').toLowerCase().includes(q) ||
        String(i.location || i.content || '').toLowerCase().includes(q)
    );
  }, [schedules, q]);

  const filteredAlbums = useMemo(() => {
    if (!q) return albums;
    return albums.filter(
      (a) =>
        String(a.title || '').toLowerCase().includes(q) ||
        String(a.description || '').toLowerCase().includes(q)
    );
  }, [albums, q]);

  const activeAlbum = useMemo(
    () => albums.find((a) => a.id === selectedAlbumId) || albums[0] || null,
    [albums, selectedAlbumId]
  );

  const activeAlbumPhotos = useMemo(() => {
    if (!activeAlbum) return [];
    return albumPhotos.filter((p) => p.album_id === activeAlbum.id);
  }, [albumPhotos, activeAlbum]);

  // Phân cụm tin tức ở Trang chủ (mỗi cụm 5 bài)
  const totalHomeNewsSections = Math.max(
    1,
    Math.ceil(allPublishedNews.length / NEWS_ITEMS_PER_SECTION)
  );
  const safeHomeNewsSectionIndex = Math.min(
    homeNewsSectionIndex,
    totalHomeNewsSections - 1
  );
  const homeNewsItems = useMemo(() => {
    if (!showAllHomeNews) {
      return allPublishedNews.slice(0, 1);
    }
    const start = safeHomeNewsSectionIndex * NEWS_ITEMS_PER_SECTION;
    return allPublishedNews.slice(start, start + NEWS_ITEMS_PER_SECTION);
  }, [allPublishedNews, showAllHomeNews, safeHomeNewsSectionIndex]);

  // Danh sách slide nổi bật ở Trang chủ
  const heroSlides = useMemo(() => {
    const combined = [
      ...allPublishedNews.filter((n) => n.image_url).slice(0, 3).map((x) => ({ ...x, _type: 'news' })),
      ...publishedAnnouncements.filter((a) => a.image_url).slice(0, 2).map((x) => ({ ...x, _type: 'announcements' })),
    ];
    if (combined.length > 0) return combined;
    return [
      {
        id: 'default-hero-1',
        _type: 'news',
        title: `Chào mừng đến với ${VILLAGE_NAME} – ${VILLAGE_FULL_ADDRESS}`,
        summary: `Cập nhật thông báo, tin tức, lịch sinh hoạt tại ${VILLAGE_HALL_NAME} và Thư viện số cộng đồng không giới hạn album.`,
        image_url: DEFAULT_BG_IMAGE,
      },
    ];
  }, [allPublishedNews, publishedAnnouncements]);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  // Sao chép liên kết chia sẻ (nổi ảnh khi dán lên Facebook/Zalo qua /api/share)
  const handleCopyShareLink = async (type, id, keyTag) => {
    const url = buildShareUrl(type, id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(keyTag || id);
      notify('Đã sao chép liên kết! Khi dán lên Facebook/Zalo sẽ tự hiển thị ảnh nổi bật.');
      setTimeout(() => setCopiedId(''), 2500);
    } catch (_) {
      window.prompt('Sao chép liên kết dưới đây:', url);
    }
  };

  // Đăng nhập / Đăng xuất quản trị viên
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (error) {
        setAuthError(error.message || 'Đăng nhập không thành công.');
      } else {
        notify('Đăng nhập quản trị thành công.');
        setLoginPassword('');
      }
    } catch (_) {
      setAuthError('Không thể kết nối tới hệ thống đăng nhập.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    await supabase.auth.signOut();
    notify('Đã đăng xuất phiên quản trị.');
  };

  // Lưu cấu hình Ảnh nền giao diện
  const saveBackgroundSetting = async (nextUrl, nextOpacity = bgOverlayOpacity) => {
    const cleanUrl = String(nextUrl || '').trim() || DEFAULT_BG_IMAGE;
    setSavingBg(true);
    try {
      const rows = [
        {
          key: 'background_image_url',
          value: cleanUrl,
          updated_at: new Date().toISOString(),
        },
        {
          key: 'background_overlay_opacity',
          value: String(nextOpacity),
          updated_at: new Date().toISOString(),
        },
      ];
      const { error } = await supabase.from('site_settings').upsert(rows, { onConflict: 'key' });
      if (error) {
        notify(`Chưa lưu được ảnh nền vào máy chủ: ${error.message}`);
      } else {
        setBgImageUrl(cleanUrl);
        setBgInputUrl(cleanUrl);
        setBgOverlayOpacity(nextOpacity);
        notify('Đã cập nhật ảnh nền giao diện cho toàn bộ ứng dụng.');
      }
    } catch (_) {
      notify('Có lỗi khi lưu ảnh nền giao diện.');
    } finally {
      setSavingBg(false);
    }
  };

  const handleUploadBackgroundFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSavingBg(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const filePath = `backgrounds/bg-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('thu-vien-so')
        .upload(filePath, file, { upsert: true });
      if (upErr) throw upErr;

      const { data: pubData } = supabase.storage
        .from('thu-vien-so')
        .getPublicUrl(filePath);
      const publicUrl = pubData?.publicUrl || '';
      if (publicUrl) {
        await saveBackgroundSetting(publicUrl, bgOverlayOpacity);
      }
    } catch (err) {
      notify(`Lỗi tải ảnh nền: ${err?.message || 'Vui lòng thử lại'}`);
    } finally {
      setSavingBg(false);
      if (bgFileInputRef.current) bgFileInputRef.current.value = '';
    }
  };

  // Quản lý Album Thư viện số (không giới hạn số album)
  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    if (!newAlbumTitle.trim()) {
      notify('Vui lòng nhập tên album.');
      return;
    }
    setAlbumBusy(true);
    try {
      let coverUrl = '';
      if (newAlbumCoverFile) {
        const ext = newAlbumCoverFile.name.split('.').pop() || 'jpg';
        const path = `albums/cover-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('thu-vien-so')
          .upload(path, newAlbumCoverFile);
        if (upErr) throw upErr;
        coverUrl = supabase.storage.from('thu-vien-so').getPublicUrl(path).data?.publicUrl || '';
      }

      const { data, error } = await supabase
        .from('digital_albums')
        .insert([
          {
            title: newAlbumTitle.trim(),
            description: newAlbumDesc.trim(),
            cover_url: coverUrl,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      setAlbums((prev) => [data, ...prev]);
      setSelectedAlbumId(data.id);
      setTargetAlbumId(data.id);
      setNewAlbumTitle('');
      setNewAlbumDesc('');
      setNewAlbumCoverFile(null);
      notify('Đã tạo album mới trong Thư viện số.');
    } catch (err) {
      notify(`Không thể tạo album: ${err?.message || 'Lỗi không xác định'}`);
    } finally {
      setAlbumBusy(false);
    }
  };

  const startEditAlbum = (album) => {
    setEditingAlbumId(album.id);
    setEditAlbumTitle(album.title || '');
    setEditAlbumDesc(album.description || '');
  };

  const handleSaveAlbumEdit = async (albumId) => {
    if (!editAlbumTitle.trim()) return;
    setAlbumBusy(true);
    try {
      const { data, error } = await supabase
        .from('digital_albums')
        .update({
          title: editAlbumTitle.trim(),
          description: editAlbumDesc.trim(),
        })
        .eq('id', albumId)
        .select()
        .single();
      if (error) throw error;
      setAlbums((prev) => prev.map((a) => (a.id === albumId ? data : a)));
      setEditingAlbumId(null);
      notify('Đã cập nhật thông tin album.');
    } catch (err) {
      notify(`Lỗi cập nhật album: ${err?.message || 'Vui lòng thử lại'}`);
    } finally {
      setAlbumBusy(false);
    }
  };

  const handleDeleteAlbum = async (album) => {
    if (!window.confirm(`Xóa album "${album.title}" cùng toàn bộ ảnh bên trong?`)) return;
    setAlbumBusy(true);
    try {
      const photosInAlbum = albumPhotos.filter((p) => p.album_id === album.id);
      const pathsToRemove = [];
      photosInAlbum.forEach((p) => {
        const sp = extractStoragePath(p.image_url, 'thu-vien-so');
        if (sp) pathsToRemove.push(sp);
      });
      const coverPath = extractStoragePath(album.cover_url, 'thu-vien-so');
      if (coverPath) pathsToRemove.push(coverPath);

      if (pathsToRemove.length > 0) {
        await supabase.storage.from('thu-vien-so').remove(pathsToRemove);
      }

      const { error } = await supabase.from('digital_albums').delete().eq('id', album.id);
      if (error) throw error;

      const remainingAlbums = albums.filter((a) => a.id !== album.id);
      setAlbums(remainingAlbums);
      setAlbumPhotos((prev) => prev.filter((p) => p.album_id !== album.id));
      if (selectedAlbumId === album.id) {
        setSelectedAlbumId(remainingAlbums[0]?.id || null);
      }
      if (targetAlbumId === album.id) {
        setTargetAlbumId(remainingAlbums[0]?.id || '');
      }
      notify('Đã xóa album và dọn ảnh đính kèm.');
    } catch (err) {
      notify(`Lỗi xóa album: ${err?.message || 'Vui lòng thử lại'}`);
    } finally {
      setAlbumBusy(false);
    }
  };

  // Tải thêm ảnh vào Album & xóa ảnh khỏi Album
  const handleUploadPhotosToAlbum = async (e) => {
    e.preventDefault();
    const albumIdToUse = targetAlbumId || selectedAlbumId || albums[0]?.id;
    if (!albumIdToUse) {
      notify('Vui lòng chọn hoặc tạo một album trước khi tải ảnh.');
      return;
    }
    if (!uploadFiles || uploadFiles.length === 0) {
      notify('Vui lòng chọn ít nhất một tấm ảnh để tải lên.');
      return;
    }

    setUploadingPhotos(true);
    try {
      const insertedRows = [];
      for (let i = 0; i < uploadFiles.length; i += 1) {
        const file = uploadFiles[i];
        const ext = file.name.split('.').pop() || 'jpg';
        const safeName = `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const storagePath = `albums/${albumIdToUse}/${safeName}`;

        const { error: upErr } = await supabase.storage
          .from('thu-vien-so')
          .upload(storagePath, file);
        if (upErr) throw upErr;

        const publicUrl =
          supabase.storage.from('thu-vien-so').getPublicUrl(storagePath).data?.publicUrl || '';

        const { data: rowData, error: insErr } = await supabase
          .from('digital_album_photos')
          .insert([
            {
              album_id: albumIdToUse,
              image_url: publicUrl,
              caption: uploadCaption.trim() || file.name.replace(/\.[^/.]+$/, ''),
            },
          ])
          .select()
          .single();

        if (insErr) throw insErr;
        insertedRows.push(rowData);
      }

      setAlbumPhotos((prev) => [...insertedRows, ...prev]);
      setSelectedAlbumId(albumIdToUse);
      setUploadFiles([]);
      setUploadCaption('');
      notify(`Đã tải lên ${insertedRows.length} ảnh vào Thư viện số.`);
    } catch (err) {
      notify(`Lỗi tải ảnh lên album: ${err?.message || 'Vui lòng thử lại'}`);
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleDeletePhotoFromAlbum = async (photo) => {
    if (!window.confirm('Xóa bức ảnh này khỏi album?')) return;
    try {
      const sp = extractStoragePath(photo.image_url, 'thu-vien-so');
      if (sp) {
        await supabase.storage.from('thu-vien-so').remove([sp]);
      }
      const { error } = await supabase.from('digital_album_photos').delete().eq('id', photo.id);
      if (error) throw error;
      setAlbumPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      notify('Đã xóa ảnh khỏi album.');
    } catch (err) {
      notify(`Không thể xóa ảnh: ${err?.message || 'Vui lòng thử lại'}`);
    }
  };

  // Đăng bài viết mới (Thông báo / Tin tức / Lịch sinh hoạt)
  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!postTitle.trim()) {
      notify('Vui lòng nhập tiêu đề bài viết.');
      return;
    }
    setSubmittingPost(true);
    try {
      let imageUrl = '';
      if (postImageFile) {
        const ext = postImageFile.name.split('.').pop() || 'jpg';
        const filePath = `posts/${postCategory}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('thu-vien-so')
          .upload(filePath, postImageFile);
        if (upErr) throw upErr;
        imageUrl =
          supabase.storage.from('thu-vien-so').getPublicUrl(filePath).data?.publicUrl || '';
      }

      const payload = {
        title: postTitle.trim(),
        summary: postSummary.trim(),
        content: postContent.trim() || postSummary.trim(),
        image_url: imageUrl,
      };
      if (postCategory === 'schedules') {
        payload.event_date = postScheduleDate || null;
        payload.location = postScheduleLocation.trim() || VILLAGE_HALL_NAME;
      }

      const { data, error } = await supabase
        .from(postCategory)
        .insert([payload])
        .select()
        .single();
      if (error) throw error;

      if (postCategory === 'announcements') setAnnouncements((prev) => [data, ...prev]);
      if (postCategory === 'news') setNewsList((prev) => [data, ...prev]);
      if (postCategory === 'schedules') setSchedules((prev) => [data, ...prev]);

      setPostTitle('');
      setPostSummary('');
      setPostContent('');
      setPostImageFile(null);
      setPostScheduleDate('');
      notify('Đã đăng bài viết mới thành công.');
    } catch (err) {
      notify(`Lỗi đăng bài: ${err?.message || 'Vui lòng thử lại'}`);
    } finally {
      setSubmittingPost(false);
    }
  };

  // Gửi phản ánh / góp ý & xóa phản ánh kèm dọn tệp đính kèm an toàn
  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!fbTitle.trim() || !fbContent.trim()) {
      notify('Vui lòng nhập tiêu đề và nội dung phản ánh/góp ý.');
      return;
    }
    setSubmittingFb(true);
    try {
      let attachmentUrl = '';
      if (fbFile) {
        const ext = fbFile.name.split('.').pop() || 'jpg';
        const path = `feedbacks/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('phan-anh-dinh-kem')
          .upload(path, fbFile);
        if (upErr) throw upErr;
        attachmentUrl =
          supabase.storage.from('phan-anh-dinh-kem').getPublicUrl(path).data?.publicUrl || '';
      }

      const { data, error } = await supabase
        .from('feedbacks')
        .insert([
          {
            sender_name: fbSenderName.trim() || 'Người dân thôn An Sơn',
            phone: fbPhone.trim(),
            title: fbTitle.trim(),
            content: fbContent.trim(),
            attachment_url: attachmentUrl,
            status: 'Tiếp nhận',
          },
        ])
        .select()
        .single();
      if (error) throw error;

      setFeedbacks((prev) => [data, ...prev]);
      setFbSenderName('');
      setFbPhone('');
      setFbTitle('');
      setFbContent('');
      setFbFile(null);
      notify('Đã gửi phản ánh/góp ý tới Ban quản trị thôn.');
    } catch (err) {
      notify(`Không gửi được phản ánh: ${err?.message || 'Vui lòng thử lại'}`);
    } finally {
      setSubmittingFb(false);
    }
  };

  const handleDeleteFeedback = async (fb) => {
    if (!window.confirm('Xóa mục phản ánh/góp ý này và dọn tệp đính kèm?')) return;
    try {
      const storagePath = extractStoragePath(fb.attachment_url, 'phan-anh-dinh-kem');
      if (storagePath) {
        await supabase.storage.from('phan-anh-dinh-kem').remove([storagePath]);
      }
      const { error } = await supabase.from('feedbacks').delete().eq('id', fb.id);
      if (error) throw error;
      setFeedbacks((prev) => prev.filter((item) => item.id !== fb.id));
      notify('Đã xóa phản ánh và dọn tệp đính kèm.');
    } catch (err) {
      notify(`Lỗi xóa phản ánh: ${err?.message || 'Vui lòng thử lại'}`);
    }
  };

  const currentHero = heroSlides[heroSlideIndex] || heroSlides[0];

  const navItems = [
    { id: 'home', label: 'Trang chủ', icon: Sparkles },
    { id: 'announcements', label: 'Thông báo', icon: Bell },
    { id: 'news', label: 'Tin tức', icon: Newspaper },
    { id: 'schedules', label: 'Lịch sinh hoạt', icon: Calendar },
    { id: 'library', label: 'Thư viện số', icon: Images },
    { id: 'feedback', label: 'Phản ánh – Góp ý', icon: MessageSquareWarning },
    { id: 'admin', label: session ? 'Quản trị thôn' : 'Quản trị', icon: ShieldCheck },
  ];

  return (
    <div className="relative min-h-screen text-slate-800">
      {/* Ảnh nền giao diện toàn trang */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-20 bg-cover bg-center bg-no-repeat transition-all duration-500"
        style={{ backgroundImage: `url("${bgImageUrl || DEFAULT_BG_IMAGE}")` }}
      />
      {/* Lớp phủ làm dịu nền giúp chữ & thẻ luôn dễ đọc */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 transition-opacity duration-300"
        style={{
          backgroundColor: `rgba(248, 250, 252, ${bgOverlayOpacity})`,
          backdropFilter: 'blur(2px)',
        }}
      />

      {/* Thông báo nhanh */}
      {toastMsg && (
        <div className="no-print fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-emerald-800 px-4 py-3 text-sm font-medium text-white shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Phần đầu trang (Header) */}
      <header className="no-print sticky top-0 z-30 border-b border-emerald-900/15 bg-emerald-800/95 text-white shadow-md backdrop-blur">
        <div className="mx-auto max-w-7xl px-3 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('home');
                setSelectedPost(null);
              }}
              className="flex items-center gap-3 text-left"
            >
              <img
                src="/logo.png"
                alt={`Logo ${VILLAGE_NAME}`}
                className="h-12 w-12 rounded-full border-2 border-amber-300 bg-white object-cover shadow"
              />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                  {VILLAGE_FULL_ADDRESS}
                </p>
                <h1 className="text-lg font-bold leading-tight sm:text-2xl">
                  {VILLAGE_NAME} Thông Minh
                </h1>
              </div>
            </button>

            {/* Ô tìm kiếm thông minh + Cỡ chữ A-/A+ + In */}
            <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:max-w-xl">
              <div className="relative min-w-[180px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tin, thông báo, album ảnh..."
                  className="w-full rounded-full bg-white py-1.5 pl-9 pr-8 text-sm text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center rounded-full bg-emerald-900/70 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFontSizeMode('normal')}
                  className={`rounded-full px-2.5 py-1 transition ${
                    fontSizeMode === 'normal' ? 'bg-white text-emerald-900' : 'text-emerald-100'
                  }`}
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => setFontSizeMode('large')}
                  className={`rounded-full px-2.5 py-1 transition ${
                    fontSizeMode === 'large' ? 'bg-amber-300 text-emerald-950' : 'text-emerald-100'
                  }`}
                >
                  A+
                </button>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                title="In trang hiện tại"
                className="flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
              >
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden md:inline">In</span>
              </button>
            </div>
          </div>

          {/* Thanh điều hướng chính */}
          <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSelectedPost(null);
                  }}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-amber-300 text-emerald-950 shadow'
                      : 'bg-emerald-900/50 text-emerald-50 hover:bg-emerald-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Nội dung chính */}
      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6">
        {/* Khung xem chi tiết bài viết */}
        {selectedPost && (
          <div className="mb-6 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-lg sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedPost(null);
                  const url = new URL(window.location.href);
                  url.searchParams.delete('post');
                  window.history.replaceState({}, '', url.toString());
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Quay lại danh sách</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleCopyShareLink(
                    selectedPost._type || 'news',
                    selectedPost.id,
                    `detail-${selectedPost.id}`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                {copiedId === `detail-${selectedPost.id}` ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Đã sao chép liên kết</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4" />
                    <span>Sao chép liên kết</span>
                  </>
                )}
              </button>
            </div>

            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {selectedPost.title}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {VILLAGE_FULL_ADDRESS} • Đăng ngày {formatDateVi(selectedPost.created_at)}
            </p>

            {selectedPost.image_url && (
              <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <img
                  src={selectedPost.image_url}
                  alt={selectedPost.title}
                  className="max-h-[460px] w-full object-cover"
                />
              </div>
            )}

            <div className="mt-5 whitespace-pre-line text-base leading-relaxed text-slate-700">
              {selectedPost.content || selectedPost.summary || ''}
            </div>
          </div>
        )}

        {/* TAB 1: TRANG CHỦ THÔNG MINH */}
        {!selectedPost && activeTab === 'home' && (
          <div className="space-y-6">
            {/* Banner tiêu điểm nổi bật + Thẻ thông tin nhanh thôn */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-white shadow-lg lg:col-span-2">
                <img
                  src={currentHero?.image_url || DEFAULT_BG_IMAGE}
                  alt={currentHero?.title || VILLAGE_NAME}
                  className="h-72 w-full object-cover opacity-75 sm:h-88"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  <span className="inline-block rounded-full bg-amber-300 px-3 py-0.5 text-xs font-bold text-emerald-950">
                    Tiêu điểm {VILLAGE_NAME}
                  </span>
                  <h2 className="mt-2 text-xl font-bold leading-snug sm:text-2xl">
                    {currentHero?.title}
                  </h2>
                  {currentHero?.summary && (
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-200">
                      {currentHero.summary}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {currentHero?.id && currentHero.id !== 'default-hero-1' && (
                        <button
                          type="button"
                          onClick={() => setSelectedPost(currentHero)}
                          className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          Xem chi tiết
                        </button>
                      )}
                      {currentHero?.id && currentHero.id !== 'default-hero-1' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyShareLink(
                              currentHero._type || 'news',
                              currentHero.id,
                              `hero-${currentHero.id}`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          <span>Sao chép liên kết</span>
                        </button>
                      )}
                    </div>

                    {heroSlides.length > 1 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setHeroSlideIndex(
                              (prev) => (prev - 1 + heroSlides.length) % heroSlides.length
                            )
                          }
                          aria-label="Slide trước"
                          className="rounded-full bg-black/50 p-1.5 text-white hover:bg-black/75"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setHeroSlideIndex((prev) => (prev + 1) % heroSlides.length)
                          }
                          aria-label="Slide kế tiếp"
                          className="rounded-full bg-black/50 p-1.5 text-white hover:bg-black/75"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Cột phải: Thông tin nhanh cộng đồng & lối tắt thông minh */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Trung tâm điều hành thôn
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      {albums.length} Album ảnh
                    </span>
                  </div>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">
                    {VILLAGE_HALL_NAME}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">{VILLAGE_FULL_ADDRESS}</p>

                  <div className="mt-3 space-y-2 text-xs text-slate-700">
                    <a
                      href={CULTURAL_HOUSE_MAP_LINK}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-lg bg-slate-50 p-2.5 font-medium text-emerald-800 hover:bg-emerald-50"
                    >
                      <MapPin className="h-4 w-4 shrink-0 text-emerald-700" />
                      <span>Xem vị trí Nhà văn hóa trên bản đồ</span>
                    </a>
                    <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-2.5">
                      <Phone className="h-4 w-4 shrink-0 text-emerald-700" />
                      <span>Liên hệ hỗ trợ thôn: {CONTACT_PHONE}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('library')}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-semibold text-white shadow hover:bg-emerald-800"
                  >
                    <Images className="h-4 w-4" />
                    <span>Thư viện số</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('feedback')}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2.5 text-xs font-bold text-emerald-950 shadow hover:bg-amber-300"
                  >
                    <MessageSquareWarning className="h-4 w-4" />
                    <span>Gửi phản ánh</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Thống kê nhanh 4 thẻ */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => setActiveTab('announcements')}
                className="rounded-2xl border border-slate-200 bg-white/95 p-4 text-left shadow-sm transition hover:border-emerald-400"
              >
                <p className="text-xs font-medium text-slate-500">Thông báo mới</p>
                <p className="mt-1 text-2xl font-bold text-emerald-800">
                  {publishedAnnouncements.length}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('news')}
                className="rounded-2xl border border-slate-200 bg-white/95 p-4 text-left shadow-sm transition hover:border-emerald-400"
              >
                <p className="text-xs font-medium text-slate-500">Tin tức cộng đồng</p>
                <p className="mt-1 text-2xl font-bold text-emerald-800">
                  {allPublishedNews.length}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('schedules')}
                className="rounded-2xl border border-slate-200 bg-white/95 p-4 text-left shadow-sm transition hover:border-emerald-400"
              >
                <p className="text-xs font-medium text-slate-500">Lịch sinh hoạt</p>
                <p className="mt-1 text-2xl font-bold text-emerald-800">
                  {publishedSchedules.length}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className="rounded-2xl border border-slate-200 bg-white/95 p-4 text-left shadow-sm transition hover:border-emerald-400"
              >
                <p className="text-xs font-medium text-slate-500">Ảnh Thư viện số</p>
                <p className="mt-1 text-2xl font-bold text-emerald-800">
                  {albumPhotos.length}
                </p>
              </button>
            </div>

            {/* Khối Tin tức trên Trang chủ */}
            <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Newspaper className="h-5 w-5 text-emerald-700" />
                  <span>Tin tức {VILLAGE_NAME}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowAllHomeNews((prev) => !prev);
                    setHomeNewsSectionIndex(0);
                  }}
                  className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  {showAllHomeNews ? 'Thu gọn tin' : 'Xem tất cả'}
                </button>
              </div>

              {homeNewsItems.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Chưa có bản tin nào phù hợp.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {homeNewsItems.map((newsItem) => (
                    <article
                      key={newsItem.id}
                      className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                    >
                      <div>
                        {newsItem.image_url && (
                          <img
                            src={newsItem.image_url}
                            alt={newsItem.title}
                            className="h-44 w-full object-cover"
                          />
                        )}
                        <div className="p-4">
                          <p className="text-[11px] font-medium text-slate-400">
                            {formatDateVi(newsItem.created_at)}
                          </p>
                          <h4 className="mt-1 line-clamp-2 text-base font-bold text-slate-900">
                            {newsItem.title}
                          </h4>
                          <p className="mt-1.5 line-clamp-3 text-sm text-slate-600">
                            {newsItem.summary || newsItem.content || ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedPost({ ...newsItem, _type: 'news' })}
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          Đọc tiếp
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyShareLink('news', newsItem.id, `home-news-${newsItem.id}`)
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          {copiedId === `home-news-${newsItem.id}` ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-700" />
                              <span>Đã sao chép</span>
                            </>
                          ) : (
                            <>
                              <Link2 className="h-3.5 w-3.5" />
                              <span>Sao chép liên kết</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {showAllHomeNews && totalHomeNewsSections > 1 && (
                <div className="mt-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={safeHomeNewsSectionIndex === 0}
                    onClick={() =>
                      setHomeNewsSectionIndex((prev) => Math.max(0, prev - 1))
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold disabled:opacity-40"
                  >
                    Trang trước
                  </button>
                  <span className="text-xs font-semibold text-slate-600">
                    Phần {safeHomeNewsSectionIndex + 1} / {totalHomeNewsSections}
                  </span>
                  <button
                    type="button"
                    disabled={safeHomeNewsSectionIndex >= totalHomeNewsSections - 1}
                    onClick={() =>
                      setHomeNewsSectionIndex((prev) =>
                        Math.min(totalHomeNewsSections - 1, prev + 1)
                      )
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold disabled:opacity-40"
                  >
                    Trang sau
                  </button>
                </div>
              )}
            </section>

            {/* Xem nhanh Thư viện số ngay trên Trang chủ */}
            <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Images className="h-5 w-5 text-emerald-700" />
                  <span>Thư viện số cộng đồng</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Mở Thư viện số ({albums.length} album)
                </button>
              </div>

              {albums.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-500">
                  Chưa có album ảnh nào được đăng.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {albums.slice(0, 3).map((alb) => {
                    const count = albumPhotos.filter((p) => p.album_id === alb.id).length;
                    const firstPhoto = albumPhotos.find((p) => p.album_id === alb.id)?.image_url;
                    const cover = alb.cover_url || firstPhoto || DEFAULT_BG_IMAGE;
                    return (
                      <div
                        key={alb.id}
                        onClick={() => {
                          setSelectedAlbumId(alb.id);
                          setActiveTab('library');
                        }}
                        className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <img
                          src={cover}
                          alt={alb.title}
                          className="h-40 w-full object-cover"
                        />
                        <div className="p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="line-clamp-1 font-bold text-slate-900">
                              {alb.title}
                            </h4>
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              {count} ảnh
                            </span>
                          </div>
                          {alb.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                              {alb.description}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2, 3, 4: THÔNG BÁO / TIN TỨC / LỊCH SINH HOẠT */}
        {!selectedPost &&
          (activeTab === 'announcements' ||
            activeTab === 'news' ||
            activeTab === 'schedules') && (
            <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md">
              <h2 className="mb-4 text-xl font-bold text-slate-900">
                {activeTab === 'announcements' && `Thông báo ${VILLAGE_NAME}`}
                {activeTab === 'news' && `Tin tức ${VILLAGE_NAME}`}
                {activeTab === 'schedules' && `Lịch sinh hoạt ${VILLAGE_NAME}`}
              </h2>

              {(() => {
                const list =
                  activeTab === 'announcements'
                    ? publishedAnnouncements
                    : activeTab === 'news'
                    ? allPublishedNews
                    : publishedSchedules;

                if (list.length === 0) {
                  return (
                    <p className="py-8 text-center text-sm text-slate-500">
                      Không có mục nào để hiển thị.
                    </p>
                  );
                }

                return (
                  <div className="space-y-4">
                    {list.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row">
                          {item.image_url && (
                            <img
                              src={item.image_url}
                              alt={item.title}
                              className="h-32 w-full rounded-lg object-cover sm:w-44"
                            />
                          )}
                          <div>
                            <p className="text-xs text-slate-400">
                              {formatDateVi(item.created_at)}
                              {item.location ? ` • Địa điểm: ${item.location}` : ''}
                              {item.event_date
                                ? ` • Thời gian: ${formatDateTimeVi(item.event_date)}`
                                : ''}
                            </p>
                            <h3 className="mt-1 text-lg font-bold text-slate-900">
                              {item.title}
                            </h3>
                            <p className="mt-1 line-clamp-3 text-sm text-slate-600">
                              {item.summary || item.content || ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-row items-center justify-end gap-2 sm:flex-col sm:justify-center">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedPost({ ...item, _type: activeTab })
                            }
                            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            Xem chi tiết
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyShareLink(
                                activeTab,
                                item.id,
                                `${activeTab}-${item.id}`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                          >
                            {copiedId === `${activeTab}-${item.id}` ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-700" />
                                <span>Đã sao chép</span>
                              </>
                            ) : (
                              <>
                                <Link2 className="h-3.5 w-3.5" />
                                <span>Sao chép liên kết</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

        {/* TAB 5: THƯ VIỆN SỐ (KHÔNG GIỚI HẠN ALBUM, XEM & TẢI ẢNH VỀ) */}
        {!selectedPost && activeTab === 'library' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                    <Images className="h-6 w-6 text-emerald-700" />
                    <span>Thư viện số {VILLAGE_NAME}</span>
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Kho lưu trữ hình ảnh hoạt động, sự kiện và tư liệu cộng đồng không giới hạn album. Bà con có thể xem và tải ảnh về máy.
                  </p>
                </div>
                {session && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('admin');
                      setAdminTab('library');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Quản lý / Thêm album & ảnh</span>
                  </button>
                )}
              </div>

              {/* Danh sách album không giới hạn */}
              <div className="mt-5">
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
                  Danh sách Album ({filteredAlbums.length})
                </h3>
                {filteredAlbums.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 py-6 text-center text-sm text-slate-500">
                    Chưa có album ảnh nào.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {filteredAlbums.map((alb) => {
                      const count = albumPhotos.filter((p) => p.album_id === alb.id).length;
                      const firstPhoto = albumPhotos.find((p) => p.album_id === alb.id)?.image_url;
                      const cover = alb.cover_url || firstPhoto || DEFAULT_BG_IMAGE;
                      const isSelected = activeAlbum?.id === alb.id;

                      return (
                        <button
                          key={alb.id}
                          type="button"
                          onClick={() => setSelectedAlbumId(alb.id)}
                          className={`overflow-hidden rounded-xl border text-left transition ${
                            isSelected
                              ? 'border-emerald-600 ring-2 ring-emerald-500/30 bg-emerald-50/40'
                              : 'border-slate-200 bg-white hover:border-emerald-400'
                          }`}
                        >
                          <img
                            src={cover}
                            alt={alb.title}
                            className="h-36 w-full object-cover"
                          />
                          <div className="p-3">
                            <div className="flex items-center justify-between gap-2">
                              <p className="line-clamp-1 font-bold text-slate-900">
                                {alb.title}
                              </p>
                              <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                                {count} ảnh
                              </span>
                            </div>
                            {alb.description && (
                              <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                                {alb.description}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Ảnh trong album đang chọn */}
            {activeAlbum && (
              <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Album: {activeAlbum.title}
                    </h3>
                    {activeAlbum.description && (
                      <p className="text-sm text-slate-600">{activeAlbum.description}</p>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {activeAlbumPhotos.length} hình ảnh
                  </span>
                </div>

                {activeAlbumPhotos.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    Album này chưa có ảnh nào.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {activeAlbumPhotos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxState({
                              open: true,
                              photos: activeAlbumPhotos,
                              index: idx,
                            })
                          }
                          className="block w-full overflow-hidden bg-slate-100"
                        >
                          <img
                            src={photo.image_url}
                            alt={photo.caption || activeAlbum.title}
                            className="h-48 w-full object-cover transition duration-300 hover:scale-105"
                          />
                        </button>
                        <div className="p-3">
                          <p className="line-clamp-2 text-xs font-medium text-slate-700">
                            {photo.caption || 'Ảnh Thư viện số'}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxState({
                                  open: true,
                                  photos: activeAlbumPhotos,
                                  index: idx,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Xem</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                downloadImageFile(
                                  photo.image_url,
                                  `${activeAlbum.title}-${idx + 1}.jpg`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Tải về</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: PHẢN ÁNH – GÓP Ý */}
        {!selectedPost && activeTab === 'feedback' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleSubmitFeedback}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md"
            >
              <h2 className="text-xl font-bold text-slate-900">
                Gửi phản ánh – góp ý tới {VILLAGE_NAME}
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Họ và tên (có thể để trống nếu muốn ẩn danh tên)
                </label>
                <input
                  type="text"
                  value={fbSenderName}
                  onChange={(e) => setFbSenderName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  placeholder="Ví dụ: Nguyễn Văn A"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Số điện thoại liên hệ
                </label>
                <input
                  type="tel"
                  value={fbPhone}
                  onChange={(e) => setFbPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  placeholder="0399..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Tiêu đề phản ánh / góp ý *
                </label>
                <input
                  type="text"
                  required
                  value={fbTitle}
                  onChange={(e) => setFbTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  placeholder="Ví dụ: Đề nghị nạo vét mương thoát nước"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nội dung chi tiết *
                </label>
                <textarea
                  required
                  rows={4}
                  value={fbContent}
                  onChange={(e) => setFbContent(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Ảnh / tệp đính kèm (tùy chọn)
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={(e) => setFbFile(e.target.files?.[0] || null)}
                  className="mt-1 block w-full text-xs text-slate-600"
                />
              </div>
              <button
                type="submit"
                disabled={submittingFb}
                className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-800 disabled:opacity-50"
              >
                {submittingFb ? 'Đang gửi...' : 'Gửi phản ánh – góp ý'}
              </button>
            </form>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md">
              <h3 className="text-lg font-bold text-slate-900">
                Danh sách phản ánh – góp ý ({feedbacks.length})
              </h3>
              {feedbacks.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Chưa có phản ánh – góp ý nào.
                </p>
              ) : (
                feedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          {fb.status || 'Tiếp nhận'}
                        </span>
                        <h4 className="mt-1 font-bold text-slate-900">{fb.title}</h4>
                      </div>
                      {session && (
                        <button
                          type="button"
                          onClick={() => handleDeleteFeedback(fb)}
                          className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                          title="Xóa phản ánh và tệp đính kèm"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">{fb.content}</p>
                    {fb.attachment_url && (
                      <a
                        href={fb.attachment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-xs font-semibold text-emerald-700 underline"
                      >
                        Xem tệp đính kèm
                      </a>
                    )}
                    <p className="mt-2 text-[11px] text-slate-400">
                      Người gửi: {fb.sender_name || 'Người dân'} • {formatDateVi(fb.created_at)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 7: TRANG QUẢN TRỊ */}
        {!selectedPost && activeTab === 'admin' && (
          <div>
            {!session ? (
              <form
                onSubmit={handleAdminLogin}
                className="mx-auto max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-lg"
              >
                <h2 className="text-xl font-bold text-slate-900">
                  Đăng nhập quản trị {VILLAGE_NAME}
                </h2>
                {authError && (
                  <p className="rounded-lg bg-red-50 p-2.5 text-xs font-semibold text-red-600">
                    {authError}
                  </p>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Mật khẩu</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {authLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </button>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setAdminTab('library')}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                        adminTab === 'library'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Thư viện số (Album & Ảnh)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminTab('appearance')}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                        adminTab === 'appearance'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Ảnh nền giao diện
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminTab('posts')}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                        adminTab === 'posts'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Đăng bài nhanh
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdminLogout}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Đăng xuất</span>
                  </button>
                </div>

                {/* Quản lý Thư viện số: Không giới hạn album, thêm/sửa/xóa album & thêm/xóa ảnh */}
                {adminTab === 'library' && (
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Cột 1: Tạo album mới + Tải nhiều ảnh vào album */}
                    <div className="space-y-6">
                      <form
                        onSubmit={handleCreateAlbum}
                        className="space-y-3 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md"
                      >
                        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                          <FolderPlus className="h-5 w-5 text-emerald-700" />
                          <span>Tạo Album mới (không giới hạn số lượng)</span>
                        </h3>
                        <input
                          type="text"
                          required
                          value={newAlbumTitle}
                          onChange={(e) => setNewAlbumTitle(e.target.value)}
                          placeholder="Tên album (VD: Ngày Đại đoàn kết thôn An Sơn)"
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                        />
                        <textarea
                          rows={2}
                          value={newAlbumDesc}
                          onChange={(e) => setNewAlbumDesc(e.target.value)}
                          placeholder="Mô tả ngắn về album..."
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                        />
                        <div>
                          <label className="block text-xs font-semibold text-slate-600">
                            Ảnh bìa album (tùy chọn)
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => setNewAlbumCoverFile(e.target.files?.[0] || null)}
                            className="mt-1 block w-full text-xs text-slate-600"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={albumBusy}
                          className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          {albumBusy ? 'Đang xử lý...' : 'Tạo Album'}
                        </button>
                      </form>

                      <form
                        onSubmit={handleUploadPhotosToAlbum}
                        className="space-y-3 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md"
                      >
                        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                          <Upload className="h-5 w-5 text-emerald-700" />
                          <span>Thêm hình ảnh vào Album</span>
                        </h3>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600">
                            Chọn Album đích
                          </label>
                          <select
                            value={targetAlbumId}
                            onChange={(e) => setTargetAlbumId(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                          >
                            <option value="">-- Chọn album --</option>
                            {albums.map((alb) => (
                              <option key={alb.id} value={alb.id}>
                                {alb.title}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600">
                            Chọn nhiều ảnh cùng lúc
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) => setUploadFiles(Array.from(e.target.files || []))}
                            className="mt-1 block w-full text-xs text-slate-600"
                          />
                          {uploadFiles.length > 0 && (
                            <p className="mt-1 text-xs font-semibold text-emerald-700">
                              Đã chọn {uploadFiles.length} ảnh
                            </p>
                          )}
                        </div>
                        <input
                          type="text"
                          value={uploadCaption}
                          onChange={(e) => setUploadCaption(e.target.value)}
                          placeholder="Chú thích ảnh (tùy chọn)"
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                        />
                        <button
                          type="submit"
                          disabled={uploadingPhotos}
                          className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-emerald-950 hover:bg-amber-300 disabled:opacity-50"
                        >
                          {uploadingPhotos ? 'Đang tải ảnh lên...' : 'Tải ảnh vào Album'}
                        </button>
                      </form>
                    </div>

                    {/* Cột 2: Điều chỉnh, thêm bớt ảnh trong từng album */}
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md">
                      <h3 className="text-base font-bold text-slate-900">
                        Danh sách Album hiện có ({albums.length})
                      </h3>

                      {albums.length === 0 ? (
                        <p className="py-6 text-center text-sm text-slate-500">
                          Chưa có album nào.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {albums.map((alb) => {
                            const photosOfAlb = albumPhotos.filter(
                              (p) => p.album_id === alb.id
                            );
                            const isEditing = editingAlbumId === alb.id;

                            return (
                              <div
                                key={alb.id}
                                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                              >
                                {isEditing ? (
                                  <div className="space-y-2">
                                    <input
                                      type="text"
                                      value={editAlbumTitle}
                                      onChange={(e) => setEditAlbumTitle(e.target.value)}
                                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                                    />
                                    <textarea
                                      rows={2}
                                      value={editAlbumDesc}
                                      onChange={(e) => setEditAlbumDesc(e.target.value)}
                                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                                    />
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleSaveAlbumEdit(alb.id)}
                                        className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-bold text-white"
                                      >
                                        Lưu tên/mô tả
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingAlbumId(null)}
                                        className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                                      >
                                        Hủy
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <h4 className="font-bold text-slate-900">{alb.title}</h4>
                                      {alb.description && (
                                        <p className="text-xs text-slate-500">
                                          {alb.description}
                                        </p>
                                      )}
                                      <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                                        {photosOfAlb.length} ảnh trong album
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => startEditAlbum(alb)}
                                        className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200"
                                        title="Sửa album"
                                      >
                                        <Edit3 className="h-4 w-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteAlbum(alb)}
                                        className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                                        title="Xóa album"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {photosOfAlb.length > 0 && (
                                  <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                                    {photosOfAlb.map((ph) => (
                                      <div
                                        key={ph.id}
                                        className="group relative overflow-hidden rounded-lg border border-slate-200"
                                      >
                                        <img
                                          src={ph.image_url}
                                          alt={ph.caption || ''}
                                          className="h-20 w-full object-cover"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleDeletePhotoFromAlbum(ph)}
                                          title="Xóa ảnh này"
                                          className="absolute right-1 top-1 rounded bg-red-600/90 p-1 text-white opacity-90 hover:bg-red-700"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Quản lý Ảnh nền giao diện */}
                {adminTab === 'appearance' && (
                  <div className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md">
                    <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                      <ImageIcon className="h-5 w-5 text-emerald-700" />
                      <span>Cài đặt Ảnh nền giao diện</span>
                    </h3>
                    <p className="text-xs text-slate-600">
                      Bạn có thể tải ảnh nền trực tiếp từ máy lên hoặc dán đường dẫn ảnh, đồng thời chỉnh độ phủ sáng để chữ luôn rõ nét.
                    </p>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Tải ảnh nền từ thiết bị
                      </label>
                      <input
                        ref={bgFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadBackgroundFile}
                        className="mt-1 block w-full text-xs text-slate-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Hoặc nhập đường dẫn (URL) ảnh nền
                      </label>
                      <input
                        type="url"
                        value={bgInputUrl}
                        onChange={(e) => setBgInputUrl(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                        placeholder="https://..."
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Độ làm dịu nền giúp chữ nổi bật ({Math.round(bgOverlayOpacity * 100)}%)
                      </label>
                      <input
                        type="range"
                        min="0.4"
                        max="0.95"
                        step="0.01"
                        value={bgOverlayOpacity}
                        onChange={(e) => setBgOverlayOpacity(Number(e.target.value))}
                        className="mt-1 w-full"
                      />
                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-200">
                      <img
                        src={bgInputUrl || DEFAULT_BG_IMAGE}
                        alt="Xem trước ảnh nền"
                        className="h-44 w-full object-cover"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={savingBg}
                        onClick={() => saveBackgroundSetting(bgInputUrl, bgOverlayOpacity)}
                        className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        {savingBg ? 'Đang lưu...' : 'Lưu ảnh nền giao diện'}
                      </button>
                      <button
                        type="button"
                        disabled={savingBg}
                        onClick={() => saveBackgroundSetting(DEFAULT_BG_IMAGE, 0.86)}
                        className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        Khôi phục mặc định
                      </button>
                    </div>
                  </div>
                )}

                {/* Đăng bài nhanh (Thông báo / Tin tức / Lịch sinh hoạt) */}
                {adminTab === 'posts' && (
                  <form
                    onSubmit={handleCreatePost}
                    className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-md"
                  >
                    <h3 className="text-lg font-bold text-slate-900">
                      Đăng nội dung mới cho {VILLAGE_NAME}
                    </h3>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Chuyên mục
                      </label>
                      <select
                        value={postCategory}
                        onChange={(e) => setPostCategory(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      >
                        <option value="news">Tin tức</option>
                        <option value="announcements">Thông báo</option>
                        <option value="schedules">Lịch sinh hoạt</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Tiêu đề *
                      </label>
                      <input
                        type="text"
                        required
                        value={postTitle}
                        onChange={(e) => setPostTitle(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Tóm tắt ngắn
                      </label>
                      <input
                        type="text"
                        value={postSummary}
                        onChange={(e) => setPostSummary(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Nội dung chi tiết
                      </label>
                      <textarea
                        rows={5}
                        value={postContent}
                        onChange={(e) => setPostContent(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                    {postCategory === 'schedules' && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Thời gian tổ chức
                          </label>
                          <input
                            type="datetime-local"
                            value={postScheduleDate}
                            onChange={(e) => setPostScheduleDate(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Địa điểm
                          </label>
                          <input
                            type="text"
                            value={postScheduleLocation}
                            onChange={(e) => setPostScheduleLocation(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Ảnh nổi bật bài viết (khi chia sẻ link lên Facebook/Zalo sẽ hiện ảnh này)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setPostImageFile(e.target.files?.[0] || null)}
                        className="mt-1 block w-full text-xs text-slate-600"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submittingPost}
                      className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {submittingPost ? 'Đang đăng...' : 'Đăng bài'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Khung xem ảnh phóng to (Lightbox) cho Thư viện số */}
      {lightboxState.open && lightboxState.photos[lightboxState.index] && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <button
            type="button"
            onClick={() => setLightboxState({ open: false, photos: [], index: 0 })}
            aria-label="Đóng ảnh"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>

          {lightboxState.photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxState((prev) => ({
                    ...prev,
                    index: (prev.index - 1 + prev.photos.length) % prev.photos.length,
                  }))
                }
                aria-label="Ảnh trước"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLightboxState((prev) => ({
                    ...prev,
                    index: (prev.index + 1) % prev.photos.length,
                  }))
                }
                aria-label="Ảnh sau"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div className="flex max-h-[90vh] max-w-4xl flex-col items-center">
            <img
              src={lightboxState.photos[lightboxState.index].image_url}
              alt={lightboxState.photos[lightboxState.index].caption || ''}
              className="max-h-[75vh] rounded-xl object-contain"
            />
            <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-white">
              <p className="text-sm">
                {lightboxState.photos[lightboxState.index].caption || ''} (
                {lightboxState.index + 1}/{lightboxState.photos.length})
              </p>
              <button
                type="button"
                onClick={() =>
                  downloadImageFile(
                    lightboxState.photos[lightboxState.index].image_url,
                    `thu-vien-so-an-son-${lightboxState.index + 1}.jpg`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" />
                <span>Tải ảnh về máy</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chân trang */}
      <footer className="no-print mt-10 border-t border-slate-200 bg-emerald-950 text-emerald-100">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs sm:flex-row sm:px-6 sm:text-left">
          <div>
            <p className="font-bold text-white">
              {VILLAGE_NAME} Thông Minh – {VILLAGE_FULL_ADDRESS}
            </p>
            <p className="mt-0.5 text-emerald-300">
              Địa điểm sinh hoạt: {VILLAGE_HALL_NAME} • Liên hệ: {CONTACT_PHONE}
            </p>
          </div>
          <p className="text-emerald-300">
            Phục vụ thông tin, thư viện số & kết nối cộng đồng địa phương
          </p>
        </div>
      </footer>
    </div>
  );
}
