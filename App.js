
import { WebView } from 'react-native-webview';
import React, { useState, useRef, useEffect } from 'react';
import { SvgUri } from 'react-native-svg';
import { VideoView, useVideoPlayer } from 'expo-video';
import {
  StatusBar,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Linking,
  Image,
  ImageBackground,
  Alert,
  Modal,
} from 'react-native';

import * as Speech from 'expo-speech';
import * as Notifications from 'expo-notifications';
import * as NavigationBar from 'expo-navigation-bar';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import mobileAds, { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const GREEN = '#00E676';
const BG = '#070B09';
const PANEL = '#111A15';
const MUTED = '#91A398';

const translateFixtureStatus = (code) => {
  const statuses = {
    NS: 'لم تبدأ بعد',
    TBD: 'موعد المباراة غير محدد',
    '1H': 'الشوط الأول',
    HT: 'استراحة بين الشوطين',
    '2H': 'الشوط الثاني',
    ET: 'وقت إضافي',
    BT: 'استراحة قبل الوقت الإضافي',
    P: 'ركلات الترجيح',
    SUSP: 'معلّقة',
    INT: 'توقفت مؤقتًا',
    FT: 'انتهت',
    AET: 'انتهت بعد وقت إضافي',
    PEN: 'انتهت بركلات الترجيح',
    PST: 'تأجلت',
    CANC: 'أُلغيت',
    ABD: 'توقفت',
    AWD: 'فوز اعتباري',
    WO: 'فوز بالانسحاب',
    LIVE: 'مباشرة',
  };

  return statuses[code] || '';
};

const TeamLogo = ({ uri, fallbackUri, size = 42, style }) => {
  const [failed, setFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    setFallbackFailed(false);
  }, [uri, fallbackUri]);

  const usingFallback = !uri || failed;
  const sourceUri = usingFallback ? fallbackUri : uri;

  const handleError = () => {
    if (!usingFallback && fallbackUri && fallbackUri !== uri) {
      setFailed(true);
    } else {
      setFallbackFailed(true);
    }
  };

  if (!sourceUri || (usingFallback && fallbackFailed)) {
    return (
      <View style={[{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }, style]}>
        <Text style={{ fontSize: size * 0.62 }}>⚽</Text>
      </View>
    );
  }

  const isSvg = usingFallback || /\.svg(?:[?#]|$)/i.test(sourceUri);

  if (isSvg) {
    return (
      <View style={[{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }, style]}>
        <SvgUri
          uri={sourceUri}
          width={size}
          height={size}
          onError={handleError}
        />
      </View>
    );
  }

  return (
    <Image
      source={{ uri: sourceUri }}
      style={[{
        width: size,
        height: size,
        resizeMode: "contain",
      }, style]}
      onError={handleError}
    />
  );
};

const platforms = [
  {
    name: 'FIFA+',
    description: 'منصة الاتحاد الدولي لكرة القدم. تتوفر عليها مباريات ومحتويات مختارة حسب المنطقة.',
    icon: '🌍',
    url: 'https://www.plus.fifa.com/',
  },
  {
    name: 'UEFA.tv',
    description: 'المنصة الرسمية للاتحاد الأوروبي لكرة القدم. توفر محتوى ومباريات مختارة وفق حقوق البث.',
    icon: '🏆',
    url: 'https://www.uefa.tv/',
  },
  {
    name: 'beIN SPORTS',
    description: 'الموقع الرسمي للقنوات الرياضية. تحقق من خدمات المشاهدة المتاحة في بلدك.',
    icon: '📺',
    url: 'https://www.bein.com/',
  },
];

const algerianChannels = [
  { name: 'القناة الأولى TV1', subtitle: 'القناة الوطنية', icon: '🇩🇿', url: 'https://www.entv.dz/ar/tv1' },
  { name: 'قناة الجزائرية TV2', subtitle: 'Canal Algérie', icon: '📺', url: 'https://www.entv.dz/ar/tv2' },
  { name: 'القناة الثالثة TV3', subtitle: 'الإخبارية', icon: '📰', url: 'https://www.entv.dz/ar/tv3' },
  { name: 'القناة الرابعة TV4', subtitle: 'تمازيغت', icon: 'ⵣ', url: 'https://www.entv.dz/dz-tif/tv4' },
  { name: 'القناة الخامسة TV5', subtitle: 'القرآن الكريم', icon: '📖', url: 'https://www.entv.dz/ar/tv5' },
  { name: 'القناة السادسة TV6', subtitle: 'الشباب والعائلة', icon: '🎬', url: 'https://www.entv.dz/ar/tv6' },
  { name: 'القناة السابعة TV7', subtitle: 'المعرفة', icon: '📚', url: 'https://www.entv.dz/ar/tv7' },
  { name: 'القناة الثامنة TV8', subtitle: 'الذاكرة', icon: '🏛️', url: 'https://www.entv.dz/ar/tv8' },
  { name: 'القناة التاسعة TV9', subtitle: 'البرلمانية', icon: '🏛️', url: 'https://www.entv.dz/ar/tv9' },
];

const beinChannels = [
  ...Array.from({ length: 9 }, (_, i) => ({
    name: `beIN SPORTS ${i + 1}`,
    subtitle: 'القنوات الرياضية الرئيسية',
    group: 'القنوات الرئيسية',
    icon: '⚽',
  })),
  { name: 'beIN SPORTS NEWS', subtitle: 'الأخبار الرياضية',
    group: 'قنوات متخصصة', icon: '📰' },
  { name: 'beIN SPORTS 4K', subtitle: 'البث بجودة فائقة حسب الباقة',
    group: 'قنوات متخصصة', icon: '📺' },
  { name: 'beIN SPORTS NBA', subtitle: 'كرة السلة الأمريكية',
    group: 'قنوات متخصصة', icon: '🏀' },
  { name: 'beIN SPORTS ENGLISH 1', subtitle: 'البث باللغة الإنجليزية',
    group: 'قنوات متخصصة', icon: '🇬🇧' },
  { name: 'beIN SPORTS ENGLISH 2', subtitle: 'البث باللغة الإنجليزية', icon: '🇬🇧' },
  { name: 'beIN SPORTS FRENCH 1', subtitle: 'البث باللغة الفرنسية',
    group: 'قنوات متخصصة', icon: '🇫🇷' },
  { name: 'beIN SPORTS FRENCH 2', subtitle: 'البث باللغة الفرنسية', icon: '🇫🇷' },
  ...Array.from({ length: 9 }, (_, i) => ({
    name: `beIN SPORTS XTRA ${i + 1}`,
    subtitle: 'قنوات رياضية إضافية حسب التوفر',
    group: 'قنوات XTRA',
    icon: '➕',
  })),
  ...Array.from({ length: 6 }, (_, i) => ({
    name: `beIN SPORTS MAX ${i + 1}`,
    subtitle: 'قنوات فعاليات ومباريات حسب التوفر',
    group: 'قنوات MAX',
    icon: '🏆',
  })),
  ...Array.from({ length: 7 }, (_, i) => ({
    name: i === 0 ? 'beIN SPORTS AFC' : `beIN SPORTS AFC ${i}`,
    subtitle: 'قنوات مسابقات الاتحاد الآسيوي حسب التوفر',
    group: 'قنوات AFC',
    icon: '🌏',
  })),
];

const officialSportsChannels = [
  {
    name: 'Arryadia',
    country: 'المغرب',
    subtitle: 'القناة الرياضية المغربية - البث الرسمي عبر SNRT',
    icon: '🇲🇦',
    url: 'https://snrtlive.ma/arryadia',
    availability: 'قد يختلف التوفر حسب المنطقة وحقوق البث',
  },
  {
    name: 'CBS Sports Golazo',
    country: 'الولايات المتحدة',
    subtitle: 'شبكة CBS الرسمية لكرة القدم',
    icon: '⚽',
    url: 'https://www.cbs.com/live-tv/stream/golazo',
    availability: 'قد يكون البث مقيداً جغرافياً',
  },
  {
    name: 'A Spor',
    country: 'تركيا',
    subtitle: 'الموقع الرسمي للقناة الرياضية',
    icon: '🇹🇷',
    url: 'https://www.aspor.com.tr/',
    availability: 'تحقق من البث المتاح على الموقع الرسمي',
  },
  {
    name: 'TF1+ Sport',
    country: 'فرنسا',
    subtitle: 'قسم الرياضة الرسمي لخدمة TF1+',
    icon: '🇫🇷',
    url: 'https://www.tf1.fr/fr-dz/programmes-tv/sport',
    availability: 'المحتوى متاح وفق البلد وحقوق العرض',
  },
];

const PredictionsPage = ({ matches = [], apiUrl, matchesApiUrl }) => {
  const [predictionStates, setPredictionStates] = useState({});
  const [predictionMatches, setPredictionMatches] = useState([]);
  const [sportApiPredictionMatches, setSportApiPredictionMatches] = useState([]);
  const [sportApiMatchesLoading, setSportApiMatchesLoading] = useState(true);
  const [sportApiMatchesError, setSportApiMatchesError] = useState('');
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [matchesError, setMatchesError] = useState('');
  const [predictionHistory, setPredictionHistory] = useState([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const teamIdsCacheRef = useRef({});
  const predictionHistoryKey = '@charara/prediction_accuracy_v1';

  // جلب مستقل لمباريات اليوم واليومين التاليين
  useEffect(() => {
    let active = true;

    const loadPredictionFixtures = async () => {
      setMatchesLoading(true);
      setMatchesError('');

      const allowedLeagueIds = new Set([
        1, 2, 3, 5, 6, 8, 9, 12, 17, 18, 24, 36, 39, 61, 78, 88,
        89, 95, 99, 100, 101, 135, 140, 141,
        186, 187, 201, 236, 324, 334, 336,
        399, 411, 403, 435, 436, 514, 570,
        66, 828, 887, 848
      ]);
      const womenPattern = /women|woman|ladies/i;
      const seenIds = new Set();
      const collected = [];
      const errors = [];

      for (let offset = 0; offset < 3; offset += 1) {
        const date = new Date();
        date.setHours(12, 0, 0, 0);
        date.setDate(date.getDate() + offset);
        const targetDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

        try {
          const response = await fetch(`${matchesApiUrl}fixtures?date=${targetDate}`);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const data = await response.json();
          const fixtures = data?.data?.response;

          if (!data?.success || !Array.isArray(fixtures)) {
            throw new Error(data?.error || 'بيانات المباريات غير صالحة');
          }

          fixtures.forEach(item => {
            const fixture = item?.fixture;
            const fixtureId = Number(fixture?.id);
            const home = item?.teams?.home;
            const away = item?.teams?.away;
            const league = item?.league;

            if (
              !Number.isSafeInteger(fixtureId) ||
              seenIds.has(fixtureId) ||
              !allowedLeagueIds.has(Number(league?.id)) ||
              !home?.name ||
              !away?.name ||
              womenPattern.test(`${home.name} ${away.name} ${league?.name || ''}`)
            ) return;

            seenIds.add(fixtureId);
            const kickoffDate = new Date(fixture.date);
            const time = Number.isNaN(kickoffDate.getTime())
              ? '--:--'
              : `${String(kickoffDate.getHours()).padStart(2, '0')}:${String(kickoffDate.getMinutes()).padStart(2, '0')}`;
            const homeScore = item.goals?.home;
            const awayScore = item.goals?.away;

            collected.push({
              home: home.name,
              away: away.name,
              homeTeamId: home.id || null,
              awayTeamId: away.id || null,
              homeLogo: home.logo || (home.id ? `https://charara-standings-api.hasnnoui73.workers.dev/teams/${home.id}/logo` : ''),
              awayLogo: away.logo || (away.id ? `https://charara-standings-api.hasnnoui73.workers.dev/teams/${away.id}/logo` : ''),
              league: league?.name || 'بطولة أخرى',
              leagueLogo: league?.logo || '',
              time,
              score: homeScore == null || awayScore == null ? null : [String(homeScore), String(awayScore)],
              status: translateFixtureStatus(fixture.status?.short) || fixture.status?.long || 'موعد المباراة',
              url: `apifootball:${fixtureId}`,
              matchDate: targetDate,
              isApiSportsFixture: true,
              apiSportsFixtureId: fixtureId,
              apiSportsFixture: item,
              streamUrl: null
            });
          });
        } catch (error) {
          errors.push(`${targetDate}: ${error.message}`);
        }
      }

      if (!active) return;
      setPredictionMatches(collected);
      setMatchesError(collected.length ? '' : (errors[0] || 'لا توجد مباريات متاحة حالياً'));
      setMatchesLoading(false);
    };

    if (matchesApiUrl) {
      loadPredictionFixtures();
    } else {
      setMatchesError('مصدر المباريات غير متاح');
      setMatchesLoading(false);
    }

    return () => { active = false; };
  }, [matchesApiUrl]);

  // جلب مباريات SportAPI بشكل مستقل عن API-Sports
  useEffect(() => {
    let active = true;

    const loadSportApiFixtures = async () => {
      setSportApiMatchesLoading(true);
      setSportApiMatchesError('');

      const seenIds = new Set();
      const collected = [];
      const errors = [];
      const womenPattern = /women|woman|ladies|السيدات|نسائي/i;

      for (let offset = 0; offset < 3; offset += 1) {
        const date = new Date();
        date.setHours(12, 0, 0, 0);
        date.setDate(date.getDate() + offset);
        const targetDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

        try {
          const response = await fetch(`${apiUrl}fixtures?date=${targetDate}`);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const data = await response.json();
          const fixtures = data?.data?.response;

          if (!data?.success || !Array.isArray(fixtures)) {
            throw new Error(data?.error || data?.message || 'بيانات SportAPI غير صالحة');
          }

          fixtures.forEach(item => {
            const fixture = item?.fixture;
            const fixtureId = Number(fixture?.id);
            const home = item?.teams?.home;
            const away = item?.teams?.away;
            const league = item?.league;

            if (
              !Number.isSafeInteger(fixtureId) ||
              fixtureId <= 0 ||
              seenIds.has(fixtureId) ||
              !home?.id ||
              !away?.id ||
              !home?.name ||
              !away?.name ||
              womenPattern.test(`${home.name} ${away.name} ${league?.name || ''}`)
            ) return;

            seenIds.add(fixtureId);
            const kickoffDate = new Date(fixture.date);
            const time = Number.isNaN(kickoffDate.getTime())
              ? '--:--'
              : `${String(kickoffDate.getHours()).padStart(2, '0')}:${String(kickoffDate.getMinutes()).padStart(2, '0')}`;

            const homeScore = item.goals?.home;
            const awayScore = item.goals?.away;

            collected.push({
              home: home.name,
              away: away.name,
              homeTeamId: home.id,
              awayTeamId: away.id,
              homeLogo: home.logo || `${apiUrl}teams/${home.id}/logo`,
              awayLogo: away.logo || `${apiUrl}teams/${away.id}/logo`,
              league: league?.name || 'بطولة أخرى',
              leagueLogo: league?.logo || '',
              time,
              score: homeScore == null || awayScore == null
                ? null
                : [String(homeScore), String(awayScore)],
              status: translateFixtureStatus(fixture.status?.short) || fixture.status?.long || 'موعد المباراة',
              url: `sportapi:${fixtureId}`,
              matchDate: targetDate,
              isSportApiFixture: true,
              sportApiFixtureId: fixtureId,
              sportApiFixture: item,
              streamUrl: null
            });
          });
        } catch (error) {
          errors.push(`${targetDate}: ${error.message}`);
        }
      }

      if (!active) return;
      setSportApiPredictionMatches(collected);
      setSportApiMatchesError(
        collected.length ? '' : (errors[0] || 'لا توجد مباريات SportAPI متاحة حالياً')
      );
      setSportApiMatchesLoading(false);
    };

    if (apiUrl) {
      loadSportApiFixtures();
    } else {
      setSportApiMatchesError('مصدر SportAPI غير متاح');
      setSportApiMatchesLoading(false);
    }

    return () => { active = false; };
  }, [apiUrl]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(predictionHistoryKey)
      .then(raw => {
        if (!active) return;
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) setPredictionHistory(parsed);
          } catch (error) {
            console.log('Prediction history parse error:', error.message);
          }
        }
        setHistoryLoaded(true);
      })
      .catch(error => {
        console.log('Prediction history load error:', error.message);
        if (active) setHistoryLoaded(true);
      });
    return () => { active = false; };
  }, []);

  const savePredictionSnapshots = snapshots => {
    if (!historyLoaded || !snapshots.length) return;
    setPredictionHistory(previous => {
      const next = [...previous];
      snapshots.forEach(snapshot => {
        if (!next.some(item => item.id === snapshot.id)) next.push(snapshot);
      });
      AsyncStorage.setItem(predictionHistoryKey, JSON.stringify(next))
        .catch(error => console.log('Prediction history save error:', error.message));
      return next;
    });
  };

  useEffect(() => {
    if (!historyLoaded || !predictionHistory.length || !Array.isArray(predictionMatches)) return;

    const finalStatuses = new Set(['FT', 'AET', 'PEN']);
    const finishedById = new Map();

    predictionMatches.forEach(match => {
      const fixtureId = Number(match?.apiSportsFixtureId);
      const fixture = match?.apiSportsFixture;
      const status = fixture?.fixture?.status?.short;
      const homeGoals = fixture?.goals?.home;
      const awayGoals = fixture?.goals?.away;

      if (
        Number.isSafeInteger(fixtureId) &&
        finalStatuses.has(status) &&
        Number.isInteger(Number(homeGoals)) &&
        Number.isInteger(Number(awayGoals)) &&
        homeGoals !== null &&
        awayGoals !== null
      ) {
        finishedById.set(fixtureId, {
          home: Number(homeGoals),
          away: Number(awayGoals)
        });
      }
    });

    if (!finishedById.size) return;

    setPredictionHistory(previous => {
      let changed = false;
      const next = previous.map(record => {
        if (record.evaluated) return record;

        const actual = finishedById.get(Number(record.fixtureId));
        if (!actual) return record;

        const predicted = String(record.predictedScore || '').match(/^(\d+)\s*[-:]\s*(\d+)$/);
        let exactCorrect = null;
        let outcomeCorrect = null;

        if (predicted) {
          const predictedHome = Number(predicted[1]);
          const predictedAway = Number(predicted[2]);
          exactCorrect = predictedHome === actual.home && predictedAway === actual.away;

          const predictedOutcome = Math.sign(predictedHome - predictedAway);
          const actualOutcome = Math.sign(actual.home - actual.away);
          outcomeCorrect = predictedOutcome === actualOutcome;
        }

        changed = true;
        return {
          ...record,
          evaluated: true,
          actualScore: `${actual.home}-${actual.away}`,
          exactCorrect,
          outcomeCorrect,
          evaluatedAt: new Date().toISOString()
        };
      });

      if (changed) {
        AsyncStorage.setItem(predictionHistoryKey, JSON.stringify(next))
          .catch(error => console.log('Prediction evaluation save error:', error.message));
        return next;
      }
      return previous;
    });
  }, [predictionMatches, historyLoaded, predictionHistory]);

  const getPredictionHistoryStats = source => {
    const records = predictionHistory.filter(item => item.source === source);
    const validRecords = records.filter(item =>
      item.evaluated &&
      /^\d+\s*[-:]\s*\d+$/.test(String(item.predictedScore || '')) &&
      typeof item.exactCorrect === 'boolean' &&
      typeof item.outcomeCorrect === 'boolean'
    );

    const exactCorrect = validRecords.filter(item => item.exactCorrect).length;
    const outcomeCorrect = validRecords.filter(item => item.outcomeCorrect).length;

    return {
      total: records.length,
      evaluated: validRecords.length,
      pending: records.filter(item => !item.evaluated).length,
      exactCorrect,
      outcomeCorrect,
      exactRate: validRecords.length
        ? Math.round((exactCorrect / validRecords.length) * 100)
        : null,
      outcomeRate: validRecords.length
        ? Math.round((outcomeCorrect / validRecords.length) * 100)
        : null
    };
  };

  const apiSportsHistoryStats = getPredictionHistoryStats('API-Sports');
  const sportApiHistoryStats = getPredictionHistoryStats('SportAPI');

  const upcomingMatches = Array.isArray(predictionMatches)
    ? predictionMatches.filter(match => {
        const status = match?.apiSportsFixture?.fixture?.status?.short;
        return match && match.home && match.away && !match.score &&
          (status === 'NS' || status === 'TBD');
      }).slice(0, 30)
    : [];

  const sportApiUpcomingMatches = Array.isArray(sportApiPredictionMatches)
    ? sportApiPredictionMatches.filter(match => {
        const status = match?.sportApiFixture?.fixture?.status?.short;
        return match && match.home && match.away && !match.score &&
          (status === "NS" || status === "TBD");
      }).slice(0, 30)
    : [];

  const allUpcomingMatches = [
    ...upcomingMatches.map(match => ({ ...match, predictionSource: "API-Sports" })),
    ...sportApiUpcomingMatches.map(match => ({ ...match, predictionSource: "SportAPI" })),
  ];

  const normalizeTeamName = value => String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\b(fc|cf|sc|ac|as)\b/g, '')
    .replace(/[^a-z0-9]/g, '');

  // أسماء بديلة موحدة للتعرف على الفرق بين مصادر البيانات
  const teamNameAliasGroups = [
    ['paris saint germain', 'paris saint-germain', 'psg', 'paris sg'],
    ['bayern munich', 'bayern münchen', 'fc bayern munich', 'fc bayern münchen'],
    ['inter milan', 'internazionale'],
    ['atletico madrid', 'atletico de madrid', 'atleti'],
    ['manchester united', 'man united', 'man utd', 'manutd'],
    ['manchester city', 'man city', 'mancity'],
    ['tottenham hotspur', 'tottenham', 'spurs'],
    ['newcastle united', 'newcastle'],
    ['west ham united', 'west ham'],
    ['wolverhampton wanderers', 'wolves'],
    ['brighton and hove albion', 'brighton'],
    ['nottingham forest', 'nottm forest'],
    ['borussia dortmund', 'dortmund', 'bvb'],
    ['borussia monchengladbach', 'monchengladbach', 'gladbach'],
    ['rb leipzig', 'rasenballsport leipzig'],
    ['bayer leverkusen', 'leverkusen'],
    ['real madrid', 'real madrid cf'],
    ['barcelona', 'fc barcelona', 'barca'],
    ['juventus', 'juve'],
    ['ac milan'],
    ['roma', 'as roma'],
    ['napoli', 'ssc napoli'],
    ['sporting cp', 'sporting lisbon', 'sporting clube de portugal'],
    ['benfica', 'sl benfica'],
    ['porto', 'fc porto'],
    ['ajax', 'afc ajax'],
    ['psv', 'psv eindhoven'],
    ['feyenoord', 'feyenoord rotterdam'],
    ['galatasaray', 'galatasaray sk'],
    ['fenerbahce', 'fenerbahce sk'],
    ['besiktas', 'besiktas jk'],
    ['al hilal', 'al-hilal'],
    ['al nassr', 'al-nassr'],
    ['al ahli'],
    ['al ittihad', 'al-ittihad'],
    ['inter miami', 'inter miami cf'],
    ['los angeles fc', 'la fc'],
    ['la galaxy', 'los angeles galaxy'],
    ['ivory coast', 'cote divoire'],
    ['south korea', 'korea republic', 'republic of korea'],
    ['north korea', 'korea dpr'],
    ['turkiye', 'turkey'],
    ['czechia', 'czech republic'],
    ['uae', 'united arab emirates'],
    ['cape verde', 'cabo verde'],
  ];

  const getTeamNameVariants = name => {
    const normalized = normalizeTeamName(name);
    const group = teamNameAliasGroups.find(items =>
      items.some(item => normalizeTeamName(item) === normalized)
    );
    return new Set([
      normalized,
      ...(group || []).map(normalizeTeamName),
    ]);
  };

  const resolveTeamId = async teamName => {
    const normalized = normalizeTeamName(teamName);
    if (!normalized) throw new Error('اسم الفريق غير صالح');

    if (teamIdsCacheRef.current[normalized]) {
      return teamIdsCacheRef.current[normalized];
    }

    const searchResponse = await fetch(
      apiUrl + 'teams/search?query=' +
      encodeURIComponent(teamName) + '&limit=20'
    );

    if (!searchResponse.ok) {
      throw new Error('تعذر البحث عن الفريق: ' + teamName);
    }

    const searchData = await searchResponse.json();
    const excluded = /(women|woman|ladies|youth|reserve|u19|u20|u21|u23|ii|iii)/i;

    const candidates = (searchData.teams || []).filter(team =>
      normalizeTeamName(team.name) === normalized &&
      !excluded.test(team.name)
    );

    if (candidates.length !== 1) {
      throw new Error(
        candidates.length === 0
          ? 'لم نعثر على تطابق دقيق للفريق: ' + teamName
          : 'اسم الفريق غير فريد، تعذر تحديد الفريق الصحيح: ' + teamName
      );
    }

    const candidate = candidates[0];
    const detailsResponse = await fetch(
      apiUrl + 'teams/details/' + candidate.id
    );

    if (!detailsResponse.ok) {
      throw new Error('تعذر التحقق من بيانات الفريق: ' + teamName);
    }

    const details = await detailsResponse.json();
    const actualName =
      details.team?.team?.name ||
      details.team?.name ||
      details.team?.team_name;

    if (!actualName || normalizeTeamName(actualName) !== normalized) {
      throw new Error('تعذر تأكيد هوية الفريق: ' + teamName);
    }

    teamIdsCacheRef.current[normalized] = candidate.id;
    return candidate.id;
  };


  const sportLogoIdsCacheRef = useRef({});
  const [sportLogoIds, setSportLogoIds] = useState({});

  const resolveSportApiTeamId = async teamName => {
    const normalized = normalizeTeamName(teamName);
    if (!normalized) return null;

    if (sportLogoIdsCacheRef.current[normalized]) {
      return sportLogoIdsCacheRef.current[normalized];
    }

    const original = String(teamName || '').trim();
    const aliasGroup = teamNameAliasGroups.find(items =>
      items.some(item => normalizeTeamName(item) === normalized)
    ) || [];

    const queryVariants = [...new Set([
      original,
      ...aliasGroup,
      original.replace(/-/g, ' '),
      original.replace(/\bMoscow\b/gi, 'Moskva'),
      original.replace(/\bMoskva\b/gi, 'Moscow'),
      original.replace(/\bSaint\b/gi, 'St'),
      original.replace(/\bSt\.\s*/gi, 'Saint '),
    ].filter(Boolean))];

    const normalizedVariants = getTeamNameVariants(original);
    const excluded = /(women|woman|ladies|youth|reserve|u19|u20|u21|u23|ii|iii)/i;
    let possible = [];

    // ابحث بالاسم الأصلي أولاً، ثم جرّب الأسماء البديلة عند الحاجة.
    for (const query of queryVariants) {
      try {
        const response = await fetch(
          apiUrl + 'teams/search?query=' +
          encodeURIComponent(query) + '&limit=50'
        );
        if (!response.ok) continue;

        const data = await response.json();
        const teams = Array.isArray(data.teams) ? data.teams : [];

        const exactMatches = teams.filter(team =>
          team &&
          team.id &&
          !excluded.test(team.name || '') &&
          normalizedVariants.has(normalizeTeamName(team.name))
        );

        if (exactMatches.length) {
          possible = [...new Map(
            exactMatches.map(team => [String(team.id), team])
          ).values()];
          break;
        }
      } catch (error) {
        // جرّب صيغة الاسم التالية عند فشل الطلب.
      }
    }

    const verifiedCandidates = (await Promise.all(
      possible.map(async team => {
        try {
          const response = await fetch(
            apiUrl + 'teams/details/' + team.id
          );
          if (!response.ok) return null;

          const details = await response.json();
          const info = details.team?.team;
          const leagues = details.team?.leagues || [];

          if (
            !info ||
            Number(info.id) !== Number(team.id) ||
            !normalizedVariants.has(normalizeTeamName(info.name)) ||
            leagues.length === 0 ||
            leagues.some(league =>
              /(women|woman|ladies)/i.test(league.name || '')
            )
          ) {
            return null;
          }

          return team;
        } catch (error) {
          return null;
        }
      })
    )).filter(Boolean);

    if (verifiedCandidates.length !== 1) return null;

    const candidate = verifiedCandidates[0];
    sportLogoIdsCacheRef.current[normalized] = candidate.id;
    return candidate.id;
  };
  useEffect(() => {
    let active = true;

    const loadLogoIds = async () => {
      const names = [
        ...new Set(
          upcomingMatches.flatMap(match => [match.home, match.away])
        )
      ];

      const results = await Promise.all(
        names.map(async name => ({
          name: normalizeTeamName(name),
          id: await resolveSportApiTeamId(name).catch(() => null)
        }))
      );

      if (!active) return;

      setSportLogoIds(previous => {
        const updated = { ...previous };
        results.forEach(item => {
          if (item.id) updated[item.name] = item.id;
        });
        return updated;
      });
    };

    loadLogoIds();

    return () => {
      active = false;
    };
  }, [predictionMatches, apiUrl]);

  const analyzeMatch = async (match, matchKey) => {
    setPredictionStates(previous => ({
      ...previous,
      [matchKey]: {
        ...(previous[matchKey] || {}),
        loading: true,
        error: '',
        sportApiError: '',
        sportApiMessage: ''
      }
    }));

    let result = null;
    let error = '';
    let sportApiResult = null;
    let sportApiError = '';
    let sportApiMessage = '';

    if (match.isSportApiFixture) {
      // SportAPI: استخدام معرّفات الفرق الأصلية من قائمة SportAPI
      try {
        const homeSportId = Number(match.homeTeamId);
        const awaySportId = Number(match.awayTeamId);

        if (
          !Number.isSafeInteger(homeSportId) || homeSportId <= 0 ||
          !Number.isSafeInteger(awaySportId) || awaySportId <= 0
        ) {
          throw new Error('معرّفات فريقي SportAPI غير متاحة');
        }

        const response = await fetch(
          `${apiUrl}predictions?home=${encodeURIComponent(homeSportId)}&away=${encodeURIComponent(awaySportId)}`
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || data.error || 'تعذر الاتصال بمصدر SportAPI');
        }

        if (data.success && data.predicted_score) {
          sportApiResult = data;
        } else {
          sportApiMessage = data.message || 'بيانات غير كافية لإصدار توقع موثوق';
        }
      } catch (err) {
        sportApiError = err.message || 'تعذر إجراء تحليل SportAPI';
      }
    } else {
      // API-Sports: استخدام معرّف المباراة الخاص به فقط
      try {
        const fixtureId = Number(match.apiSportsFixtureId);

        if (!Number.isSafeInteger(fixtureId) || fixtureId <= 0) {
          throw new Error('معرّف مباراة API-Sports غير متاح');
        }

        const response = await fetch(
          `${matchesApiUrl}predictions?fixture=${encodeURIComponent(fixtureId)}`
        );
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || data.message || 'تعذر إجراء تحليل API-Sports');
        }

        const item = data.data?.response?.[0];
        const prediction = item?.predictions;

        if (!prediction) {
          throw new Error('لا توجد توقعات API-Sports متاحة حالياً');
        }

        const percent = prediction.percent || {};
        const parsePercent = value => {
          const number = Number.parseFloat(String(value ?? '').replace('%', ''));
          return Number.isFinite(number) ? number : null;
        };

        const homeGoals = prediction.goals?.home;
        const awayGoals = prediction.goals?.away;
        const expectedGoals = {
          home: homeGoals != null && String(homeGoals).trim() !== '' ? String(homeGoals) : null,
          away: awayGoals != null && String(awayGoals).trim() !== '' ? String(awayGoals) : null
        };

        const h2hItems = Array.isArray(item.h2h) ? item.h2h : [];

        result = {
          success: true,
          predicted_score: 'غير متاح',
          expected_goals: expectedGoals,
          probabilities: {
            home_win: parsePercent(percent.home),
            draw: parsePercent(percent.draw),
            away_win: parsePercent(percent.away)
          },
          sample_size: {
            home_team: 'غير متاح',
            away_team: 'غير متاح'
          },
          note: prediction.advice || 'توقع إحصائي تقديري وليس ضماناً للنتيجة',
          head_to_head: {
            success: true,
            team1_id: item.teams?.home?.id,
            team2_id: item.teams?.away?.id,
            matches: h2hItems.map(entry => ({
              id: entry.fixture?.id,
              date: entry.fixture?.date || '',
              league_name: entry.league?.name || '',
              home_id: entry.teams?.home?.id,
              away_id: entry.teams?.away?.id,
              home_team: entry.teams?.home?.name || '',
              away_team: entry.teams?.away?.name || '',
              home_score: entry.goals?.home,
              away_score: entry.goals?.away
            }))
          }
        };
      } catch (err) {
        error = err.message || 'حدث خطأ أثناء تحليل API-Sports';
      }
    }

    // حفظ التوقع في سجل المصدر الذي حلل المباراة فقط
    const sourceIsSportApi = Boolean(match.isSportApiFixture);
    const historyFixtureId = Number(
      sourceIsSportApi ? match.sportApiFixtureId : match.apiSportsFixtureId
    );

    if (Number.isSafeInteger(historyFixtureId) && historyFixtureId > 0) {
      const sourceResult = sourceIsSportApi ? sportApiResult : result;
      const sourceName = sourceIsSportApi ? 'SportAPI' : 'API-Sports';

      if (sourceResult?.success && sourceResult.predicted_score) {
        savePredictionSnapshots([{
          id: `${historyFixtureId}:${sourceIsSportApi ? 'sportapi' : 'api-sports'}`,
          fixtureId: historyFixtureId,
          source: sourceName,
          home: match.home,
          away: match.away,
          league: match.league || '',
          matchDate: sourceIsSportApi
            ? match.sportApiFixture?.fixture?.date || match.matchDate || ''
            : match.apiSportsFixture?.fixture?.date || match.matchDate || '',
          createdAt: new Date().toISOString(),
          evaluated: false,
          actualScore: null,
          predictedScore: sourceResult.predicted_score
        }]);
      }
    }

    setPredictionStates(previous => ({
      ...previous,
      [matchKey]: {
        loading: false,
        result,
        error,
        sportApiResult,
        sportApiError,
        sportApiMessage
      }
    }));
  };

  return (
    <View style={{ paddingBottom: 24 }}>
      <View style={{
        backgroundColor: '#101A14',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#245235',
        padding: 20,
        marginBottom: 16,
      }}>
        <Text style={{
          color: GREEN,
          fontSize: 24,
          fontWeight: '900',
          textAlign: 'right',
        }}>
          📊 CHARARA PREDICTIONS
        </Text>
        <Text style={{
          color: MUTED,
          fontSize: 13,
          textAlign: 'right',
          marginTop: 9,
          lineHeight: 22,
        }}>
          Football match analysis powered by API-Sports predictions and available statistical data.
        </Text>
      </View>

      <View style={{
        backgroundColor: '#101A14',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#245235',
        padding: 14,
        marginBottom: 18,
      }}>
        <Text style={{
          color: GREEN,
          fontSize: 17,
          fontWeight: '900',
          textAlign: 'right',
          marginBottom: 12,
        }}>
          📈 PREDICTION ACCURACY HISTORY
        </Text>

        {!historyLoaded ? (
          <Text style={{ color: MUTED, textAlign: 'right' }}>
            Loading prediction history...
          </Text>
        ) : (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              { name: 'API-Sports', stats: apiSportsHistoryStats },
              { name: 'SportAPI', stats: sportApiHistoryStats }
            ].map(source => (
              <View key={source.name} style={{
                flex: 1,
                backgroundColor: '#17251B',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: '#31543A',
                padding: 10,
              }}>
                <Text style={{
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: '900',
                  textAlign: 'right',
                  marginBottom: 10,
                }}>
                  {source.name}
                </Text>

                <Text style={{ color: MUTED, fontSize: 11, textAlign: 'right' }}>
                  Exact Score Accuracy
                </Text>
                <Text style={{
                  color: GREEN,
                  fontSize: 21,
                  fontWeight: '900',
                  textAlign: 'right',
                }}>
                  {source.stats.exactRate === null ? '—' : `${source.stats.exactRate}%`}
                </Text>

                <Text style={{ color: MUTED, fontSize: 11, textAlign: 'right', marginTop: 7 }}>
                  Match Outcome Accuracy
                </Text>
                <Text style={{
                  color: '#FFD166',
                  fontSize: 19,
                  fontWeight: '900',
                  textAlign: 'right',
                }}>
                  {source.stats.outcomeRate === null ? '—' : `${source.stats.outcomeRate}%`}
                </Text>

                <Text style={{ color: '#D0DAD2', fontSize: 11, textAlign: 'right', marginTop: 9 }}>
                  Evaluated: {source.stats.evaluated}
                </Text>
                <Text style={{ color: MUTED, fontSize: 11, textAlign: 'right', marginTop: 3 }}>
                  Pending results: {source.stats.pending}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={{
        backgroundColor: '#17251B',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#31543A',
        padding: 15,
        marginBottom: 18,
      }}>
        <Text style={{
          color: '#FFD166',
          fontSize: 13,
          fontWeight: '900',
          textAlign: 'right',
        }}>
          ⚠️ Predictions are estimates, not guaranteed results
        </Text>
        <Text style={{
          color: '#D0DAD2',
          fontSize: 12,
          textAlign: 'right',
          marginTop: 7,
          lineHeight: 21,
        }}>
          لا نعرض توقعاً عند نقص البيانات أو تعذر التأكد من هوية الفريق.
        </Text>
      </View>

      <Text style={{
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '900',
        textAlign: 'right',
        marginBottom: 12,
      }}>
        المباريات المتاحة للتحليل
      </Text>

      {matchesLoading ? (
        <Text style={{ color: MUTED, textAlign: 'center', marginBottom: 14 }}>
          جارٍ جلب مباريات اليوم واليومين القادمين...
        </Text>
      ) : null}
      {!matchesLoading && matchesError ? (
        <Text style={{ color: '#FFD166', textAlign: 'center', marginBottom: 14 }}>
          {matchesError}
        </Text>
      ) : null}

      {sportApiMatchesLoading ? (
        <Text style={{ color: "#FFD166", textAlign: "center", marginBottom: 14 }}>
          جارٍ جلب مباريات SportAPI...
        </Text>
      ) : null}
      {!sportApiMatchesLoading && sportApiMatchesError ? (
        <Text style={{ color: "#FFD166", textAlign: "center", marginBottom: 14 }}>
          SportAPI: {sportApiMatchesError}
        </Text>
      ) : null}

      {allUpcomingMatches.length > 0 ? (
        allUpcomingMatches.map((match, index) => {
          const matchKey = match.predictionSource === "SportAPI"
            ? `sportapi:${match.sportApiFixtureId}`
            : `api-sports:${match.apiSportsFixtureId || index}`;
          const isSportApiMatch = match.predictionSource === "SportAPI";
          const prediction = predictionStates[matchKey] || {};



          return (
            <>
              {(index === 0 || allUpcomingMatches[index - 1]?.predictionSource !== match.predictionSource) ? (
                <Text style={{ color: GREEN, fontSize: 15, fontWeight: "900", textAlign: "right", marginTop: 12, marginBottom: 10 }}>
                  {match.predictionSource === "API-Sports" ? "⚽ مباريات API-Sports" : "⚽ مباريات SportAPI"}
                </Text>
              ) : null}
              <View
              key={matchKey}
              style={{
                backgroundColor: '#111A15',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: '#294735',
                padding: 15,
                marginBottom: 10,
              }}
            >
              <Text style={{
                color: MUTED,
                fontSize: 11,
                textAlign: 'center',
                marginBottom: 10,
              }}>
                {match.league || 'بطولة أخرى'}
              </Text>

              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <View style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}>
                  <Text style={{
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontWeight: '900',
                    flex: 1,
                    textAlign: 'left',
                  }}>
                    {match.home}
                  </Text>
                  <TeamLogo
                    uri={match.homeLogo}
                    fallbackUri={null}
                    size={32}
                    style={{ marginLeft: 7 }}
                  />
                </View>

                <Text style={{
                  color: GREEN,
                  fontSize: 12,
                  fontWeight: '900',
                  marginHorizontal: 10,
                }}>
                  VS
                </Text>

                <View style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}>
                  <TeamLogo
                    uri={match.awayLogo}
                    fallbackUri={null}
                    size={32}
                    style={{ marginRight: 7 }}
                  />
                  <Text style={{
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontWeight: '900',
                    flex: 1,
                    textAlign: 'right',
                  }}>
                    {match.away}
                  </Text>
                </View>
              </View>

              {!isSportApiMatch && prediction.result?.success ? (() => {
                const expectedGoals = prediction.result.expected_goals || {};
                const probabilities = prediction.result.probabilities || {};
                return (
                  <View style={{
                    flexDirection: 'row',
                    direction: 'ltr',
                    alignItems: 'center',
                    marginTop: 12,
                    padding: 10,
                    backgroundColor: '#101D17',
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: '#31543A',
                  }}>
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900', textAlign: 'center' }}>
                        {match.home}
                      </Text>
                      <Text style={{ color: GREEN, fontSize: 21, fontWeight: '900', marginTop: 5 }}>
                        {expectedGoals.home ?? '—'}
                      </Text>
                      <Text style={{ color: MUTED, fontSize: 10 }}>Expected Goals</Text>
                      <Text style={{ color: '#65D98B', fontSize: 13, fontWeight: '900', marginTop: 5 }}>
                        {probabilities.home_win != null ? `${probabilities.home_win}%` : '—'}
                      </Text>
                      <Text style={{ color: MUTED, fontSize: 10 }}>Win Chance</Text>
                    </View>

                    <View style={{ alignItems: 'center', paddingHorizontal: 8 }}>
                      <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900' }}>
                        {'—'}
                      </Text>
                      <Text style={{ color: '#FFD166', fontSize: 13, fontWeight: '900', marginTop: 7 }}>
                        {probabilities.draw != null ? `${probabilities.draw}%` : '—'}
                      </Text>
                      <Text style={{ color: MUTED, fontSize: 10 }}>Draw</Text>
                    </View>

                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900', textAlign: 'center' }}>
                        {match.away}
                      </Text>
                      <Text style={{ color: GREEN, fontSize: 21, fontWeight: '900', marginTop: 5 }}>
                        {expectedGoals.away ?? '—'}
                      </Text>
                      <Text style={{ color: MUTED, fontSize: 10 }}>Expected Goals</Text>
                      <Text style={{ color: '#65D98B', fontSize: 13, fontWeight: '900', marginTop: 5 }}>
                        {probabilities.away_win != null ? `${probabilities.away_win}%` : '—'}
                      </Text>
                      <Text style={{ color: MUTED, fontSize: 10 }}>Win Chance</Text>
                    </View>
                  </View>
                );
              })() : null}

              <Text style={{
                color: MUTED,
                fontSize: 11,
                textAlign: 'center',
                marginTop: 10,
              }}>
                {match.matchDate || ''} {match.time || ''}
              </Text>

              <TouchableOpacity
                disabled={!!prediction.loading || !historyLoaded}
                onPress={() => analyzeMatch(match, matchKey)}
                style={{
                  backgroundColor: prediction.loading || !historyLoaded ? '#26352B' : '#153D27',
                  padding: 13,
                  borderRadius: 10,
                  marginTop: 13,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  color: prediction.loading ? MUTED : GREEN,
                  fontWeight: '900',
                  fontSize: 13,
                }}>
                  {prediction.loading ? 'جارٍ تحليل المباراة...' : '📊 حلّل المباراة'}
                </Text>
              </TouchableOpacity>

              {!isSportApiMatch && prediction.error ? (
                <Text style={{
                  color: '#FFD166',
                  fontSize: 12,
                  textAlign: 'center',
                  marginTop: 12,
                  lineHeight: 20,
                }}>
                  {prediction.error}
                </Text>
              ) : null}

              {isSportApiMatch && prediction.sportApiResult?.success ? (() => {
                const sport = prediction.sportApiResult;
                const probabilities = sport.probabilities || {};
                const goals = sport.expected_goals || {};
                const display = value => value != null && Number.isFinite(Number(value))
                  ? String(value)
                  : '—';

                return (
                  <View style={{
                    backgroundColor: '#14251D',
                    borderRadius: 12,
                    padding: 13,
                    marginTop: 12,
                    borderWidth: 1,
                    borderColor: '#347653',
                  }}>
                    <Text style={{
                      color: '#65D98B',
                      fontSize: 15,
                      fontWeight: '900',
                      textAlign: 'center',
                    }}>
                      SPORTAPI PREDICTION
                    </Text>

                    <View style={{
                      flexDirection: 'row',
                      direction: 'ltr',
                      alignItems: 'center',
                      marginTop: 12,
                    }}>
                      <View style={{ flex: 1, alignItems: 'center' }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900', textAlign: 'center' }}>
                          {match.home}
                        </Text>
                        <Text style={{ color: '#65D98B', fontSize: 21, fontWeight: '900', marginTop: 5 }}>
                          {display(goals.home)}
                        </Text>
                        <Text style={{ color: MUTED, fontSize: 10 }}>Expected Goals</Text>
                        <Text style={{ color: '#65D98B', fontSize: 13, fontWeight: '900', marginTop: 5 }}>
                          {display(probabilities.home_win)}{probabilities.home_win != null ? '%' : ''}
                        </Text>
                        <Text style={{ color: MUTED, fontSize: 10 }}>Win Chance</Text>
                      </View>

                      <View style={{ alignItems: 'center', paddingHorizontal: 8 }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900', writingDirection: 'ltr' }}>
                          {sport.predicted_score || '—'}
                        </Text>
                        <Text style={{ color: '#FFD166', fontSize: 13, fontWeight: '900', marginTop: 7 }}>
                          {display(probabilities.draw)}{probabilities.draw != null ? '%' : ''}
                        </Text>
                        <Text style={{ color: MUTED, fontSize: 10 }}>Draw</Text>
                      </View>

                      <View style={{ flex: 1, alignItems: 'center' }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900', textAlign: 'center' }}>
                          {match.away}
                        </Text>
                        <Text style={{ color: '#65D98B', fontSize: 21, fontWeight: '900', marginTop: 5 }}>
                          {display(goals.away)}
                        </Text>
                        <Text style={{ color: MUTED, fontSize: 10 }}>Expected Goals</Text>
                        <Text style={{ color: '#65D98B', fontSize: 13, fontWeight: '900', marginTop: 5 }}>
                          {display(probabilities.away_win)}{probabilities.away_win != null ? '%' : ''}
                        </Text>
                        <Text style={{ color: MUTED, fontSize: 10 }}>Win Chance</Text>
                      </View>
                    </View>

                    <Text style={{
                      color: MUTED,
                      fontSize: 10,
                      textAlign: 'center',
                      marginTop: 12,
                      writingDirection: 'ltr',
                    }}>
                      Recent completed matches: Home {sport.sample_size?.home_team ?? '—'} · Away {sport.sample_size?.away_team ?? '—'}
                    </Text>
                    <Text style={{
                      color: '#FFD166',
                      fontSize: 10,
                      textAlign: 'center',
                      marginTop: 8,
                    }}>
                      {sport.note || 'Statistical estimate, not a guaranteed result'}
                    </Text>
                  </View>
                );
              })() : null}

              {isSportApiMatch && prediction.sportApiMessage ? (
                <Text style={{
                  color: '#FFD166',
                  fontSize: 11,
                  textAlign: 'center',
                  marginTop: 10,
                }}>
                  SportAPI: {prediction.sportApiMessage}
                </Text>
              ) : null}

              {isSportApiMatch && prediction.sportApiError ? (
                <Text style={{
                  color: MUTED,
                  fontSize: 11,
                  textAlign: 'center',
                  marginTop: 10,
                }}>
                  تعذر تحليل SportAPI: {prediction.sportApiError}
                </Text>
              ) : null}

              {!isSportApiMatch && prediction.result?.success ? (
                <View style={{
                  backgroundColor: '#17251B',
                  borderRadius: 12,
                  padding: 13,
                  marginTop: 12,
                  borderWidth: 1,
                  borderColor: '#31543A',
                }}>
                  {prediction.result.head_to_head ? (
                    <View style={{
                      backgroundColor: '#101A14',
                      borderRadius: 10,
                      padding: 12,
                      marginTop: 15,
                      borderWidth: 1,
                      borderColor: '#31543A',
                    }}>
                      <Text style={{
                        color: GREEN,
                        fontSize: 14,
                        fontWeight: '900',
                        textAlign: 'center',
                        marginBottom: 10,
                      }}>
                        ⚔️ المواجهات المباشرة
                      </Text>

                      {prediction.result.head_to_head.success ? (() => {
                        const h2hMatches = Array.isArray(prediction.result.head_to_head.matches)
                          ? prediction.result.head_to_head.matches
                          : [];
                        const firstId = Number(prediction.result.head_to_head.team1_id);
                        const secondId = Number(prediction.result.head_to_head.team2_id);

                        const summary = h2hMatches.reduce((acc, item) => {
                          const homeId = Number(item.home_id);
                          const awayId = Number(item.away_id);
                          if (item.home_score == null || item.away_score == null) return acc;
                  const homeGoals = Number(item.home_score);
                  const awayGoals = Number(item.away_score);

                          if (!Number.isFinite(homeGoals) || !Number.isFinite(awayGoals)) return acc;

                          let firstGoals;
                          let secondGoals;

                          if (homeId === firstId && awayId === secondId) {
                            firstGoals = homeGoals;
                            secondGoals = awayGoals;
                          } else if (homeId === secondId && awayId === firstId) {
                            firstGoals = awayGoals;
                            secondGoals = homeGoals;
                          } else {
                            return acc;
                          }

                          if (firstGoals > secondGoals) acc.firstWins++;
                          else if (firstGoals < secondGoals) acc.secondWins++;
                          else acc.draws++;

                          return acc;
                        }, { firstWins: 0, secondWins: 0, draws: 0 });

                        return (
                          <>
                            {h2hMatches.length > 0 ? (
                              <>
                                <Text style={{
                                  color: '#FFFFFF',
                                  fontSize: 12,
                                  textAlign: 'center',
                                  marginBottom: 12,
                                }}>
                                  إجمالي المواجهات: {h2hMatches.length}
                                </Text>

                                <View style={{
                                  flexDirection: 'row',
                                  justifyContent: 'space-around',
                                  marginBottom: 13,
                                }}>
                                  <View style={{ alignItems: 'center', flex: 1 }}>
                                    <Text style={{ color: GREEN, fontSize: 20, fontWeight: '900' }}>
                                      {summary.firstWins}
                                    </Text>
                                    <Text style={{ color: MUTED, fontSize: 10, textAlign: 'center' }}>
                                      فوز {match.home}
                                    </Text>
                                  </View>
                                  <View style={{ alignItems: 'center', flex: 1 }}>
                                    <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '900' }}>
                                      {summary.draws}
                                    </Text>
                                    <Text style={{ color: MUTED, fontSize: 10 }}>
                                      تعادل
                                    </Text>
                                  </View>
                                  <View style={{ alignItems: 'center', flex: 1 }}>
                                    <Text style={{ color: '#FFB86B', fontSize: 20, fontWeight: '900' }}>
                                      {summary.secondWins}
                                    </Text>
                                    <Text style={{ color: MUTED, fontSize: 10, textAlign: 'center' }}>
                                      فوز {match.away}
                                    </Text>
                                  </View>
                                </View>

                                <Text style={{
                                  color: '#FFFFFF',
                                  fontSize: 12,
                                  fontWeight: '900',
                                  textAlign: 'right',
                                  marginBottom: 8,
                                }}>
                                  آخر المواجهات
                                </Text>

                                {h2hMatches.slice(0, 5).map((item, index) => (
                                  <View
                                    key={String(item.id || item.date || index)}
                                    style={{
                                      backgroundColor: '#17251B',
                                      borderRadius: 8,
                                      padding: 9,
                                      marginTop: 6,
                                    }}
                                  >
                                    <Text style={{
                                      color: '#FFFFFF',
                                      fontSize: 11,
                                      fontWeight: '900',
                                      textAlign: 'center',
                                    }}>
                                      {item.home_team || 'الفريق الأول'}  {item.home_score} - {item.away_score}  {item.away_team || 'الفريق الثاني'}
                                    </Text>
                                    <Text style={{
                                      color: MUTED,
                                      fontSize: 10,
                                      textAlign: 'center',
                                      marginTop: 5,
                                    }}>
                                      {item.date || ''} · {item.league_name || 'بطولة غير محددة'}
                                    </Text>
                                  </View>
                                ))}
                              </>
                            ) : (
                              <Text style={{
                                color: MUTED,
                                fontSize: 11,
                                textAlign: 'center',
                              }}>
                                لا توجد مواجهات مباشرة متاحة بين الفريقين.
                              </Text>
                            )}
                          </>
                        );
                      })() : (
                        <Text style={{
                          color: MUTED,
                          fontSize: 11,
                          textAlign: 'center',
                        }}>
                          تعذر جلب بيانات المواجهات المباشرة حالياً.
                        </Text>
                      )}
                    </View>
                  ) : null}

                </View>
              ) : null}


            </View>
            </>
          );
        })
      ) : (
        <View style={{
          backgroundColor: '#111A15',
          borderRadius: 14,
          padding: 22,
          alignItems: 'center',
        }}>
          <Text style={{ fontSize: 30 }}>⚽</Text>
          <Text style={{
            color: MUTED,
            textAlign: 'center',
            marginTop: 10,
          }}>
            لا توجد مباريات قادمة متاحة حالياً.
          </Text>
        </View>
      )}
    </View>
  );
};



const OtherPage = ({ tab, apiUrl, language, setLanguage, soundEnabled, setSoundEnabled, pushStatus }) => {
  const [selectedLeague, setSelectedLeague] = useState('دوري أبطال أوروبا');

  const [standings, setStandings] = useState([]);
  const [standingsLoading, setStandingsLoading] = useState(false);
  const [standingsError, setStandingsError] = useState('');
  const [leagueFixtures, setLeagueFixtures] = useState({ upcoming: [], results: [] });
  const [leagueFixturesLoading, setLeagueFixturesLoading] = useState(false);
  const [leagueFixturesError, setLeagueFixturesError] = useState('');
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teamDetails, setTeamDetails] = useState(null);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamError, setTeamError] = useState('');

  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [playerDetails, setPlayerDetails] = useState(null);
  const [playerLoading, setPlayerLoading] = useState(false);
  const [playerError, setPlayerError] = useState('');

  const loadPlayerDetails = async (player) => {
    if (!player?.slug) {
      setPlayerError('لا تتوفر بيانات هذا اللاعب.');
      return;
    }

    setSelectedPlayer(player);
    setPlayerDetails(null);
    setPlayerError('');
    setPlayerLoading(true);

    try {
      const response = await fetch(
        `https://charara-sport-standings-api.hasnnoui73.workers.dev/players/slug/${encodeURIComponent(player.slug)}`
      );
      const payload = await response.json();

      if (!response.ok || !payload.success || !payload.player) {
        throw new Error('Player details request failed');
      }

      setPlayerDetails({
        ...payload.player,
        team: payload.team,
        league: payload.league,
        season: payload.season,
        career: payload.career,
        matches: payload.matches || [],
      });
    } catch (error) {
      setPlayerError('تعذر تحميل ملف اللاعب حالياً. حاول لاحقاً.');
    } finally {
      setPlayerLoading(false);
    }
  };

  const loadTeamDetails = async (team) => {
    if (!team) return;

    setSelectedTeam(team);
    setTeamDetails(null);
    setTeamError('');
    setTeamLoading(true);

    if (!team.slug) {
      setTeamError('لا تتوفر بيانات قائمة هذا المنتخب في مصدر البيانات الحالي.');
      setTeamLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `https://charara-sport-standings-api.hasnnoui73.workers.dev/teams/slug/${encodeURIComponent(team.slug)}`
      );
      const payload = await response.json();

      if (!response.ok || !payload.success || !payload.team) {
        throw new Error('Team details request failed');
      }

      setTeamDetails(payload);
    } catch (error) {
      setTeamError('تعذر تحميل مباريات المنتخب حالياً. حاول مرة أخرى.');
    } finally {
      setTeamLoading(false);
    }
  };

  const leagueIds = {
    'كأس أمم إفريقيا': '123',
    'دوري أبطال أوروبا': '18',
    'الدوري الإنجليزي': '24',
    'الدوري الإسباني': '1',
    'الدوري الألماني': '2',
    'الدوري الإيطالي': '3',
    'الدوري الفرنسي': '9',
    'دوري أبطال إفريقيا': '68116',
    'كأس الكونفدرالية الإفريقية': '68117',
    'تصفيات أمم إفريقيا': '72',
    'الدوري الأوروبي': '22',
    'دوري المؤتمر الأوروبي': '23',
    'كأس العالم': '14022',
    'تصفيات كأس العالم الأوروبية': '74',
    'تصفيات كأس العالم لأمريكا الشمالية': '104',
    'الدوري النيجيري': '66',
    'الدوري الجنوب إفريقي': '92',
    'دوري أبطال آسيا للنخبة': '68084',
    'دوري أبطال آسيا 2': '68085',
  };

  useEffect(() => {
    let active = true;
    setStandings([]);
    setStandingsError('');
    setStandingsLoading(true);

    const isAfcon = false; // كأس إفريقيا تستخدم SportAPI Worker
    const isAlgerian = selectedLeague === 'الدوري الجزائري';
    const leagueId = leagueIds[selectedLeague];

    if (!isAfcon && !isAlgerian && !leagueId) {
      setStandingsLoading(false);
      setStandingsError('الترتيب غير متوفر لهذه البطولة من مصدر البيانات الحالي.');
      return () => { active = false; };
    }

    const request = isAfcon
      ? fetch('https://site.api.espn.com/apis/v2/sports/soccer/caf.nations/standings')
          .then(async response => {
            const payload = await response.json();
            if (!response.ok || !Array.isArray(payload.children)) {
              throw new Error('AFCON standings request failed');
            }

            const rows = payload.children.flatMap(group => {
              const entries = group.standings?.entries || [];
              const groupRows = entries.map((entry, index) => {
                const stats = Object.fromEntries(
                  (entry.stats || []).map(item => [
                    item.name,
                    item.displayValue ?? item.value ?? '0'
                  ])
                );

                const number = name => {
                  const value = Number.parseFloat(
                    String(stats[name] ?? '0').replace('+', '')
                  );
                  return Number.isFinite(value) ? value : 0;
                };

                return {
                  group: group.name,
                  position: number('rank') || index + 1,
                  team: {
                    id: entry.team?.id,
                    name: entry.team?.displayName || entry.team?.name || '—',
                    short_name: entry.team?.shortDisplayName || entry.team?.abbreviation || entry.team?.name || '—',
                  },
                  played: number('gamesPlayed'),
                  won: number('wins'),
                  draw: number('ties'),
                  lost: number('losses'),
                  goals_for: number('pointsFor'),
                  goals_against: number('pointsAgainst'),
                  goal_difference: number('pointDifferential'),
                  points: number('points'),
                };
              });

              return groupRows.sort((a, b) => a.position - b.position);
            });

            if (!rows.length) throw new Error('No AFCON standings');
            return rows;
          })
      : isAlgerian
        ? fetch('https://charara-standings-api.hasnnoui73.workers.dev/standings?league=186&season=2024')
            .then(async response => {
              const payload = await response.json();
              const groups = payload.data?.response || [];
              const entries = groups.flatMap(item => item.league?.standings || []);

              if (!response.ok || !payload.success || !entries.length) {
                throw new Error('Algerian standings unavailable');
              }

              return entries.map(row => ({
                group: 'الدوري الجزائري • موسم 2024',
                position: row.rank,
                team: {
                  id: row.team?.id,
                  name: row.team?.name || '—',
                  short_name: row.team?.name || '—',
                },
                played: row.all?.played ?? 0,
                won: row.all?.win ?? 0,
                draw: row.all?.draw ?? 0,
                lost: row.all?.lose ?? 0,
                goals_for: row.all?.goals?.for ?? 0,
                goals_against: row.all?.goals?.against ?? 0,
                goal_difference: row.goalsDiff ?? 0,
                points: row.points ?? 0,
              }));
            })
        : fetch(`https://charara-sport-standings-api.hasnnoui73.workers.dev/standings/${leagueId}`)
            .then(async response => {
            const payload = await response.json();
            if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
              throw new Error('Standings request failed');
            }
            let rows = payload.data;

            const espnLeagueCodes = {
          '123': 'caf.nations',
          '18': 'uefa.champions',
          '24': 'eng.1',
          '1': 'esp.1',
          '2': 'ger.1',
          '3': 'ita.1',
          '9': 'fra.1',
          '22': 'uefa.europa',
          '23': 'uefa.europa.conf',
        };

        const espnCode = espnLeagueCodes[String(leagueId)];

        if (espnCode) {
          try {
            const espnResponse = await fetch(
              'https://site.api.espn.com/apis/v2/sports/soccer/' +
              espnCode + '/standings'
            );

            if (!espnResponse.ok) {
              throw new Error('ESPN logos request failed');
            }

            const espnPayload = await espnResponse.json();
            const logoMap = new Map();

            const normalizeName = value => {
              const name = String(value || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[^a-z0-9]/g, '');

              const aliases = {
                psg: 'parissaintgermain',
                parissg: 'parissaintgermain',
                internazionale: 'intermilan',
                inter: 'intermilan',
                manutd: 'manchesterunited',
                manunited: 'manchesterunited',
                brighton: 'brightonandhovealbion',
                leverkusen: 'bayerleverkusen',
              };

              return aliases[name] || name;
            };

            (espnPayload.children || []).forEach(group => {
              (group.standings?.entries || []).forEach(entry => {
                const name = normalizeName(
                  entry.team?.displayName || entry.team?.name
                );
                const logo =
                  entry.team?.logos?.[0]?.href ||
                  entry.team?.logo ||
                  '';
                if (name && logo) logoMap.set(name, logo);
              });
            });

            rows = rows.map(row => {
              const name = normalizeName(row.team?.name);
              return {
                ...row,
                team: {
                  ...row.team,
                  logo: logoMap.get(name) || row.team?.logo || '',
                },
              };
            });
          } catch (error) {
            console.log('Team logos unavailable:', error.message);
          }
        }

        return rows;
          });

    request
      .then(data => {
        if (active) setStandings(data);
      })
      .catch(() => {
        if (active) {
          setStandingsError('تعذر تحميل الترتيب حالياً. حاول مرة أخرى لاحقاً.');
        }
      })
      .finally(() => {
        if (active) setStandingsLoading(false);
      });

    return () => { active = false; };
  }, [selectedLeague]);


  useEffect(() => {
    const leagueId = leagueIds[selectedLeague];
    if (!leagueId) return;

    let active = true;

    const refreshStandings = async () => {
      try {
        const response = await fetch(
          apiUrl + 'standings/' + leagueId
        );
        const payload = await response.json();

        if (active && response.ok && payload.success && Array.isArray(payload.data)) {
          setStandings(current => payload.data.map(row => {
            const previous = current.find(item =>
              String(item.team?.id) === String(row.team?.id)
            );

            return {
              ...row,
              team: {
                ...row.team,
                logo: row.team?.logo || previous?.team?.logo || '',
              },
            };
          }));
          setStandingsError('');
        }
      } catch (error) {
        console.log('Standings refresh error:', error.message);
      }
    };

    const interval = setInterval(refreshStandings, 5 * 60 * 1000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [selectedLeague]);

  useEffect(() => {
    const leagueId = leagueIds[selectedLeague];
    let active = true;

    setLeagueFixtures({ upcoming: [], results: [] });
    setLeagueFixturesError('');

    if (!leagueId) {
      setLeagueFixturesLoading(false);
      setLeagueFixturesError('مواعيد الدوري الجزائري غير متاحة من المصدر الحالي.');
      return () => { active = false; };
    }

    const loadLeagueFixtures = async () => {
      setLeagueFixturesLoading(true);
      try {
        const response = await fetch(
          apiUrl + 'league-fixtures/' + leagueId
        );
        const payload = await response.json();

        if (!response.ok || !payload.success || !payload.data) {
          throw new Error('League fixtures request failed');
        }

        if (active) {
          setLeagueFixtures({
            upcoming: Array.isArray(payload.data.upcoming_fixtures)
              ? payload.data.upcoming_fixtures : [],
            results: Array.isArray(payload.data.recent_results)
              ? payload.data.recent_results : [],
          });
          setLeagueFixturesError('');
        }
      } catch (error) {
        if (active) {
          setLeagueFixtures({ upcoming: [], results: [] });
          setLeagueFixturesError('تعذر تحميل مباريات البطولة حالياً. حاول لاحقاً.');
        }
      } finally {
        if (active) setLeagueFixturesLoading(false);
      }
    };

    loadLeagueFixtures();
    const interval = setInterval(loadLeagueFixtures, 5 * 60 * 1000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [selectedLeague]);

  const leagues = [
    { name: 'دوري أبطال أوروبا', country: 'أوروبا', icon: '🏆', color: '#D9B45B' },
    { name: 'الدوري الإنجليزي', country: 'إنجلترا', icon: '🏴', color: '#A78BFA' },
    { name: 'الدوري الإسباني', country: 'إسبانيا', icon: '🇪🇸', color: '#F87171' },
    { name: 'الدوري الألماني', country: 'ألمانيا', icon: '🇩🇪', color: '#FBBF24' },
    { name: 'الدوري الإيطالي', country: 'إيطاليا', icon: '🇮🇹', color: '#60A5FA' },
    { name: 'الدوري الفرنسي', country: 'فرنسا', icon: '🇫🇷', color: '#818CF8' },
    { name: 'الدوري الجزائري', country: 'الجزائر • موسم 2024', icon: '🇩🇿', color: '#34D399' },
    { name: 'الدوري الأوروبي', country: 'أوروبا', icon: '🏆', color: '#F97316' },
    { name: 'دوري المؤتمر الأوروبي', country: 'أوروبا', icon: '🏆', color: '#A3A3A3' },
    { name: 'دوري أبطال إفريقيا', country: 'إفريقيا', icon: '🏆', color: '#FBBF24' },
    { name: 'كأس الكونفدرالية الإفريقية', country: 'إفريقيا', icon: '🏆', color: '#D97706' },
    { name: 'تصفيات أمم إفريقيا', country: 'إفريقيا', icon: '🌍', color: '#34D399' },
    { name: 'كأس أمم إفريقيا', country: 'إفريقيا • نسخة 2025', icon: '🏆', color: '#FBBF24' },
    { name: 'كأس العالم', country: 'العالم • FIFA', icon: '🌍', color: '#34D399' },
    { name: 'تصفيات كأس العالم الأوروبية', country: 'أوروبا', icon: '🌍', color: '#60A5FA' },
    { name: 'تصفيات كأس العالم لأمريكا الشمالية', country: 'أمريكا الشمالية والوسطى', icon: '🌎', color: '#F87171' },
    { name: 'الدوري النيجيري', country: 'نيجيريا • إفريقيا', icon: '🇳🇬', color: '#34D399' },
    { name: 'الدوري الجنوب إفريقي', country: 'جنوب إفريقيا', icon: '🇿🇦', color: '#FBBF24' },
    { name: 'دوري أبطال آسيا للنخبة', country: 'آسيا', icon: '🏆', color: '#60A5FA' },
    { name: 'دوري أبطال آسيا 2', country: 'آسيا', icon: '🏆', color: '#A78BFA' },
  ];

  if (tab === 'البطولات') {
    return (
      <View style={{ gap: 18, paddingBottom: 20 }}>
        <View style={{
          backgroundColor: '#0D1D13',
          borderWidth: 1.5,
          borderColor: '#28613C',
          borderRadius: 25,
          padding: 23,
        }}>
          <Text style={{ color: GREEN, fontSize: 13, fontWeight: 'bold', textAlign: 'right' }}>
            CHARARA SPORT • LEAGUES
          </Text>
          <Text style={{ color: '#FFFFFF', fontSize: 25, fontWeight: 'bold', textAlign: 'right', marginTop: 10 }}>
            عالم البطولات
          </Text>
          <Text style={{ color: MUTED, fontSize: 13, textAlign: 'right', marginTop: 7, lineHeight: 22 }}>
            اختر البطولة لمتابعة معلوماتها والترتيب عند توفر البيانات الرسمية.
          </Text>
        </View>

        <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', textAlign: 'right' }}>
اختر البطولة
</Text>

<ScrollView
horizontal
showsHorizontalScrollIndicator={false}
contentContainerStyle={{
  flexDirection: 'row-reverse',
  gap: 10,
  paddingVertical: 8,
}}
>
{leagues.map((league) => {
  const active = selectedLeague === league.name;
  return (
    <TouchableOpacity
      key={league.name}
      onPress={() => setSelectedLeague(league.name)}
      activeOpacity={0.8}
      style={{
        width: 165,
        minHeight: 125,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: active ? '#173522' : '#101713',
        borderWidth: active ? 2 : 1,
        borderColor: active ? GREEN : '#26372D',
        borderRadius: 20,
        padding: 14,
      }}
    >
      <Text style={{ fontSize: 27 }}>{league.icon}</Text>
      <Text
        numberOfLines={2}
        style={{
          color: active ? GREEN : '#FFFFFF',
          fontSize: 13,
          fontWeight: 'bold',
          textAlign: 'center',
          marginTop: 8,
        }}
      >
        {league.name}
      </Text>
      <Text style={{ color: MUTED, fontSize: 11, marginTop: 4 }}>
        {league.country}
      </Text>
    </TouchableOpacity>
  );
})}
</ScrollView>
        <View style={{
          backgroundColor: '#0F1C14',
          borderWidth: 1.5,
          borderColor: '#28613C',
          borderRadius: 23,
          padding: 20,
          marginTop: 6,
        }}>
          <Text style={{ color: GREEN, fontSize: 12, fontWeight: 'bold', textAlign: 'right' }}>
            البطولة المختارة
          </Text>
          <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: 'bold', textAlign: 'right', marginTop: 9 }}>
            {selectedLeague}
          </Text>
          <View style={{
            backgroundColor: '#111F16',
            borderRadius: 16,
            padding: 16,
            marginTop: 16,
            borderWidth: 1,
            borderColor: '#263F2E',
          }}>
            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: 'bold', textAlign: 'right' }}>
              جدول الترتيب
            </Text>
            {standingsLoading ? (
              <Text style={{ color: MUTED, fontSize: 13, textAlign: 'right', marginTop: 12 }}>
                جاري تحميل الترتيب...
              </Text>
            ) : standingsError ? (
              <Text style={{ color: MUTED, fontSize: 13, textAlign: 'right', marginTop: 12, lineHeight: 23 }}>
                {standingsError}
              </Text>
            ) : standings.length > 0 ? (
              <View style={{ marginTop: 14 }}>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#203329',
                  paddingVertical: 11,
                  paddingHorizontal: 5,
                  borderRadius: 9,
                }}>
                  <Text style={{ color: GREEN, width: 32, textAlign: 'center', fontSize: 11, fontWeight: '900' }}>م</Text>
                  <Text style={{ color: GREEN, flex: 1, textAlign: 'right', fontSize: 11, fontWeight: '900' }}>الفريق</Text>
                  <Text style={{ color: GREEN, width: 30, textAlign: 'center', fontSize: 10, fontWeight: '900' }}>لعب</Text>
                  {selectedLeague === 'تصفيات أمم إفريقيا' && <>
                    <Text style={{ color: GREEN, width: 23, textAlign: 'center', fontSize: 10, fontWeight: '900' }}>ف</Text>
                    <Text style={{ color: GREEN, width: 23, textAlign: 'center', fontSize: 10, fontWeight: '900' }}>ت</Text>
                    <Text style={{ color: GREEN, width: 23, textAlign: 'center', fontSize: 10, fontWeight: '900' }}>خ</Text>
                  </>}
                  <Text style={{ color: GREEN, width: 34, textAlign: 'center', fontSize: 10, fontWeight: '900' }}>فارق</Text>
                  <Text style={{ color: GREEN, width: 38, textAlign: 'center', fontSize: 11, fontWeight: '900' }}>نقاط</Text>
                </View>

                {standings.map((row, index) => (
                  <View key={`${row.group || selectedLeague}-${row.team?.id || row.position || index}`}>
                    {row.group && (index === 0 || standings[index - 1]?.group !== row.group) ? (
                      <Text style={{ color: '#FBBF24', fontSize: 14, fontWeight: '900', textAlign: 'right', marginTop: 16, marginBottom: 5 }}>
                        {row.group}
                      </Text>
                    ) : null}
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 13,
                        paddingHorizontal: 5,
                        borderBottomWidth: 1,
                        borderBottomColor: '#26372D',
                      }}
                    >
                      <Text style={{ color: MUTED, width: 32, textAlign: 'center', fontSize: 12 }}>
                        {row.position ?? index + 1}
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          if (row.team) {
                            loadTeamDetails(row.team);
                          }
                        }}
                        activeOpacity={0.7}
                        style={{ flex: 1 }}
                      >
                          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', flex: 1 }}>
                            <TeamLogo uri={row.team?.logo} size={24} style={{ marginLeft: 8 }} />
                            <Text numberOfLines={1} style={{ flex: 1, color: ['تصفيات أمم إفريقيا', 'كأس أمم إفريقيا'].includes(selectedLeague) ? GREEN : '#FFFFFF', textAlign: 'right', fontSize: 12, fontWeight: 'bold' }}>
                              {row.team?.short_name || row.team?.name || '—'}
                            </Text>
                          </View>
                      </TouchableOpacity>
                      <Text style={{ color: '#FFFFFF', width: 30, textAlign: 'center', fontSize: 11 }}>
                        {row.played ?? 0}
                      </Text>
                      {selectedLeague === 'تصفيات أمم إفريقيا' && <>
                        <Text style={{ color: '#34D399', width: 23, textAlign: 'center', fontSize: 11 }}>{row.won ?? 0}</Text>
                        <Text style={{ color: '#FBBF24', width: 23, textAlign: 'center', fontSize: 11 }}>{row.draw ?? 0}</Text>
                        <Text style={{ color: '#F87171', width: 23, textAlign: 'center', fontSize: 11 }}>{row.lost ?? 0}</Text>
                      </>}
                      <Text style={{ color: '#FFFFFF', width: 34, textAlign: 'center', fontSize: 11 }}>
                        {row.goal_difference > 0 ? `+${row.goal_difference}` : (row.goal_difference ?? 0)}
                      </Text>
                      <Text style={{ color: GREEN, width: 38, textAlign: 'center', fontSize: 13, fontWeight: '900' }}>
                        {row.points ?? 0}
                      </Text>
                    </View>
                    {selectedLeague === 'تصفيات أمم إفريقيا' && Array.isArray(row.form) && row.form.length > 0 && (
                      <View style={{ alignItems: 'flex-end', paddingHorizontal: 8, paddingBottom: 9 }}>
                        <Text style={{ color: MUTED, fontSize: 10, marginBottom: 5 }}>آخر النتائج</Text>
                        <View style={{ flexDirection: 'row', gap: 5 }}>
                          {row.form.slice(-5).map((item, formIndex) => {
                            const result = item.result;
                            const resultColor = result === 'W' ? '#34D399' : result === 'D' ? '#FBBF24' : '#F87171';
                            const resultLabel = result === 'W' ? 'ف' : result === 'D' ? 'ت' : 'خ';
                            return (
                              <View key={item.date || formIndex} style={{
                                width: 23,
                                height: 23,
                                borderRadius: 6,
                                backgroundColor: resultColor + '22',
                                borderWidth: 1,
                                borderColor: resultColor,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}>
                                <Text style={{ color: resultColor, fontSize: 11, fontWeight: '900' }}>{resultLabel}</Text>
                              </View>
                            );
                          })}
                        </View>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <Text style={{ color: MUTED, fontSize: 13, textAlign: 'right', marginTop: 12 }}>
                لا توجد بيانات ترتيب متاحة حالياً.
              </Text>
            )}
          </View>

          <View style={{
            backgroundColor: '#111A15',
            borderWidth: 1,
            borderColor: '#245235',
            borderRadius: 14,
            padding: 14,
            marginTop: 15,
          }}>
            <Text style={{ color: GREEN, fontSize: 15, fontWeight: '900', textAlign: 'right' }}>
              مباريات البطولة
            </Text>

            {leagueFixturesLoading ? (
              <Text style={{ color: MUTED, textAlign: 'right', marginTop: 12 }}>
                جاري تحميل مباريات البطولة...
              </Text>
            ) : leagueFixturesError ? (
              <Text style={{ color: MUTED, textAlign: 'right', marginTop: 12, lineHeight: 22 }}>
                {leagueFixturesError}
              </Text>
            ) : (
              <>
                <Text style={{ color: GREEN, fontWeight: '900', textAlign: 'right', marginTop: 15, marginBottom: 9 }}>
                  المباريات القادمة
                </Text>
                {leagueFixtures.upcoming.length ? (
                  leagueFixtures.upcoming.slice(0, 10).map((match, index) => (
                    <View key={String(match.id || index)} style={{
                      backgroundColor: '#19251E',
                      borderRadius: 9,
                      padding: 11,
                      marginBottom: 7,
                    }}>
                      <Text style={{ color: MUTED, textAlign: 'right', fontSize: 10 }}>
                        {match.date || match.datetime || '—'} • {match.stage || ''}
                      </Text>
                      <Text style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 13, fontWeight: 'bold', marginTop: 7 }}>
                        {match.home_team || '—'} ضد {match.away_team || '—'}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={{ color: MUTED, textAlign: 'right', fontSize: 12 }}>
                    لا توجد مباريات قادمة مسجلة حالياً.
                  </Text>
                )}

                <Text style={{ color: GREEN, fontWeight: '900', textAlign: 'right', marginTop: 15, marginBottom: 9 }}>
                  آخر النتائج
                </Text>
                {leagueFixtures.results.length ? (
                  leagueFixtures.results.slice(0, 10).map((match, index) => (
                    <View key={String(match.id || index)} style={{
                      backgroundColor: '#19251E',
                      borderRadius: 9,
                      padding: 11,
                      marginBottom: 7,
                    }}>
                      <Text style={{ color: MUTED, textAlign: 'right', fontSize: 10 }}>
                        {match.date || '—'} • {match.stage || ''}
                      </Text>
                      <Text style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 13, fontWeight: 'bold', marginTop: 7 }}>
                        {match.home_team || '—'} {match.home_score ?? '—'} - {match.away_score ?? '—'} {match.away_team || '—'}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={{ color: MUTED, textAlign: 'right', fontSize: 12 }}>
                    لا توجد نتائج سابقة مسجلة حالياً.
                  </Text>
                )}
              </>
            )}
          </View>

          {['تصفيات أمم إفريقيا', 'كأس أمم إفريقيا'].includes(selectedLeague) && selectedTeam && (
            <View style={{
              backgroundColor: '#111A15',
              borderWidth: 1,
              borderColor: '#245235',
              borderRadius: 15,
              padding: 14,
              marginTop: 15,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedTeam(null);
                    setTeamDetails(null);
                    setTeamError('');
                  }}
                  style={{ padding: 7 }}
                >
                  <Text style={{ color: '#F87171', fontSize: 13, fontWeight: 'bold' }}>إغلاق ✕</Text>
                </TouchableOpacity>
                <Text style={{ color: GREEN, fontSize: 17, fontWeight: '900', textAlign: 'right', flex: 1 }}>
                  {teamDetails?.team?.name || selectedTeam.name || selectedTeam.short_name}
                </Text>
              </View>

              {teamDetails?.team?.coach_name ? (
                <Text style={{ color: MUTED, textAlign: 'right', fontSize: 11, marginTop: 5 }}>
                  المدرب: {teamDetails.team.coach_name}
                </Text>
              ) : null}

              {teamLoading ? (
                <Text style={{ color: MUTED, textAlign: 'right', marginTop: 15 }}>
                  جاري تحميل مباريات المنتخب...
                </Text>
              ) : teamError ? (
                <Text style={{ color: '#F87171', textAlign: 'right', marginTop: 15 }}>
                  {teamError}
                </Text>
              ) : teamDetails ? (
                <>
                  <Text style={{ color: GREEN, textAlign: 'right', fontWeight: '900', marginTop: 18, marginBottom: 9 }}>
                    المباريات السابقة
                  </Text>
                  {teamDetails.results?.length ? teamDetails.results.map((match, index) => (
                    <View key={match.id || index} style={{
                      backgroundColor: '#19251E',
                      borderRadius: 9,
                      padding: 11,
                      marginBottom: 7,
                    }}>
                      <Text style={{ color: MUTED, textAlign: 'right', fontSize: 10 }}>
                        {match.date || '—'} • {match.league_name || ''}
                      </Text>
                      <Text style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 13, fontWeight: 'bold', marginTop: 7 }}>
                        {match.home_team}  {match.home_score ?? '—'} - {match.away_score ?? '—'}  {match.away_team}
                      </Text>
                    </View>
                  )) : (
                    <Text style={{ color: MUTED, textAlign: 'right', fontSize: 12 }}>لا توجد مباريات سابقة.</Text>
                  )}

                  <Text style={{ color: GREEN, textAlign: 'right', fontWeight: '900', marginTop: 15, marginBottom: 9 }}>
                    المباريات القادمة
                  </Text>
                  {teamDetails.upcoming?.length ? teamDetails.upcoming.map((match, index) => (
                    <View key={match.id || index} style={{
                      backgroundColor: '#19251E',
                      borderRadius: 9,
                      padding: 11,
                      marginBottom: 7,
                    }}>
                      <Text style={{ color: MUTED, textAlign: 'right', fontSize: 10 }}>
                        {match.date || '—'} • {match.league_name || ''}
                      </Text>
                      <Text style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 13, fontWeight: 'bold', marginTop: 7 }}>
                        {match.home_team}  ضد  {match.away_team}
                      </Text>
                      <Text style={{ color: GREEN, textAlign: 'center', fontSize: 11, marginTop: 5 }}>
                        {match.datetime || match.status || ''}
                      </Text>
                    </View>
                  )) : (
                    <Text style={{ color: MUTED, textAlign: 'right', fontSize: 12 }}>لا توجد مباريات قادمة حالياً.</Text>
                  )}

                  <Text style={{ color: GREEN, textAlign: 'right', fontWeight: '900', marginTop: 20, marginBottom: 10 }}>
                    قائمة لاعبي المنتخب ({teamDetails.squad?.length || 0})
                  </Text>
                  {teamDetails.squad?.length ? teamDetails.squad.map((player, index) => (
                    <TouchableOpacity
                      key={player.slug || index}
                      activeOpacity={0.8}
                      onPress={() => loadPlayerDetails(player)}
                      style={{
                        backgroundColor: '#19251E',
                        borderRadius: 9,
                        padding: 11,
                        marginBottom: 7,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Text style={{ color: GREEN, fontSize: 13, fontWeight: '900' }}>
                        #{player.jersey_number ?? '—'}
                      </Text>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={{ color: '#FFFFFF', textAlign: 'right', fontSize: 13, fontWeight: 'bold' }}>
                          {player.full_name || 'لاعب'}
                        </Text>
                        <Text style={{ color: MUTED, textAlign: 'right', fontSize: 11, marginTop: 4 }}>
                          {player.position === 'Goalkeeper' ? 'حارس مرمى' :
                           player.position === 'Defender' ? 'مدافع' :
                           player.position === 'Midfielder' ? 'وسط ميدان' :
                           player.position === 'Attacker' || player.position === 'Forward' ? 'مهاجم' :
                           player.position || 'غير محدد'}
                        </Text>
                        <Text style={{ color: GREEN, textAlign: 'right', fontSize: 10, marginTop: 4 }}>
                          اضغط لعرض ملف اللاعب
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )) : (
                    <Text style={{ color: MUTED, textAlign: 'right', fontSize: 12 }}>
                      لا تتوفر قائمة اللاعبين حالياً.
                    </Text>
                  )}

                  {selectedPlayer ? (
                    <View style={{
                      backgroundColor: '#19251E',
                      borderColor: '#245235',
                      borderWidth: 1,
                      borderRadius: 12,
                      padding: 14,
                      marginTop: 12,
                    }}>
                      <TouchableOpacity
                        onPress={() => {
                          setSelectedPlayer(null);
                          setPlayerDetails(null);
                          setPlayerError('');
                        }}
                        style={{ alignSelf: 'flex-start', padding: 6 }}
                      >
                        <Text style={{ color: GREEN, fontWeight: '900' }}>إغلاق ✕</Text>
                      </TouchableOpacity>

                      {playerLoading ? (
                        <Text style={{ color: MUTED, textAlign: 'center', padding: 18 }}>
                          جارٍ تحميل ملف اللاعب...
                        </Text>
                      ) : playerError ? (
                        <Text style={{ color: '#FF8A80', textAlign: 'center', padding: 12 }}>
                          {playerError}
                        </Text>
                      ) : playerDetails ? (
                        <>
                          {playerDetails.photo_url ? (
                            <Image
                              source={{ uri: playerDetails.photo_url }}
                              style={{ width: 110, height: 110, borderRadius: 55, alignSelf: 'center', marginBottom: 12, backgroundColor: '#26352B' }}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={{ width: 110, height: 110, borderRadius: 55, alignSelf: 'center', marginBottom: 12, backgroundColor: '#26352B', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: GREEN }}>
                              <Text style={{ color: GREEN, fontSize: 38, fontWeight: '900' }}>
                                {(playerDetails.full_name || selectedPlayer.full_name || '?').charAt(0)}
                              </Text>
                              <Text style={{ color: MUTED, fontSize: 9, marginTop: 3 }}>لا توجد صورة</Text>
                            </View>
                          )}

                          <Text style={{ color: GREEN, textAlign: 'center', fontSize: 17, fontWeight: '900' }}>
                            {playerDetails.full_name || playerDetails.name || selectedPlayer.full_name}
                          </Text>
                          <Text style={{ color: MUTED, textAlign: 'center', fontSize: 12, marginTop: 6 }}>
                            {playerDetails.position || selectedPlayer.position || 'المركز غير متوفر'}
                          </Text>
                          <Text style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 12, marginTop: 8 }}>
                            {playerDetails.team?.full_name || 'النادي غير متوفر'}
                          </Text>
                          <Text style={{ color: MUTED, textAlign: 'center', fontSize: 11, marginTop: 4 }}>
                            {playerDetails.league?.name || 'البطولة غير متوفرة'}
                          </Text>

                          <View style={{ marginTop: 14, gap: 9 }}>
                            <Text style={{ color: '#FFFFFF', textAlign: 'right', fontSize: 12 }}>الجنسية: {playerDetails.nationality || selectedPlayer.nationality || 'غير متوفرة'}</Text>
                            <Text style={{ color: '#FFFFFF', textAlign: 'right', fontSize: 12 }}>رقم القميص: {playerDetails.jersey_number ?? selectedPlayer.jersey_number ?? '—'}</Text>
                            <Text style={{ color: '#FFFFFF', textAlign: 'right', fontSize: 12 }}>تاريخ الميلاد: {playerDetails.date_of_birth || 'غير متوفر'}</Text>
                            <Text style={{ color: '#FFFFFF', textAlign: 'right', fontSize: 12 }}>الطول: {playerDetails.height || 'غير متوفر'}</Text>
                            <Text style={{ color: '#FFFFFF', textAlign: 'right', fontSize: 12 }}>الوزن: {playerDetails.weight || 'غير متوفر'}</Text>
                          </View>

                          <View style={{ marginTop: 18, padding: 12, backgroundColor: '#111A15', borderRadius: 12 }}>
                            <Text style={{ color: GREEN, textAlign: 'right', fontSize: 14, fontWeight: '900', marginBottom: 12 }}>إحصائيات الموسم</Text>
                            {[
                              ['المشاركات', playerDetails.season?.appearances],
                              ['المباريات أساسياً', playerDetails.season?.starts],
                              ['دقائق اللعب', playerDetails.season?.minutes],
                              ['الأهداف', playerDetails.season?.goals],
                              ['التمريرات الحاسمة', playerDetails.season?.assists],
                              ['التصديات', playerDetails.season?.saves],
                              ['التمريرات', playerDetails.season?.passes],
                              ['دقة التمرير', playerDetails.season?.pass_accuracy == null ? null : playerDetails.season.pass_accuracy + '%'],
                              ['البطاقات الصفراء', playerDetails.season?.yellow],
                              ['البطاقات الحمراء', playerDetails.season?.red],
                            ].map(([label, value]) => (
                              <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: '#26352B' }}>
                                <Text style={{ color: '#FFFFFF', fontSize: 12 }}>{value ?? '—'}</Text>
                                <Text style={{ color: MUTED, fontSize: 12 }}>{label}</Text>
                              </View>
                            ))}
                          </View>

                          <View style={{ marginTop: 12, padding: 12, backgroundColor: '#111A15', borderRadius: 12 }}>
                            <Text style={{ color: GREEN, textAlign: 'right', fontSize: 14, fontWeight: '900', marginBottom: 12 }}>إحصائيات المسيرة</Text>
                            {[
                              ['المشاركات', playerDetails.career?.appearances],
                              ['دقائق اللعب', playerDetails.career?.minutes],
                              ['الأهداف', playerDetails.career?.goals],
                              ['التمريرات الحاسمة', playerDetails.career?.assists],
                              ['التصديات', playerDetails.career?.saves],
                              ['التمريرات', playerDetails.career?.passes],
                              ['دقة التمرير', playerDetails.career?.pass_accuracy == null ? null : playerDetails.career.pass_accuracy + '%'],
                            ].map(([label, value]) => (
                              <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: '#26352B' }}>
                                <Text style={{ color: '#FFFFFF', fontSize: 12 }}>{value ?? '—'}</Text>
                                <Text style={{ color: MUTED, fontSize: 12 }}>{label}</Text>
                              </View>
                            ))}
                          </View>

                          <View style={{ marginTop: 12, padding: 12, backgroundColor: '#111A15', borderRadius: 12 }}>
                            <Text style={{ color: GREEN, textAlign: 'right', fontSize: 14, fontWeight: '900', marginBottom: 12 }}>آخر خمس مباريات</Text>
                            {playerDetails.matches?.length ? (
                              playerDetails.matches.slice(0, 5).map((match, index) => (
                                <View key={String(match.fixture_id || index)} style={{ paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#26352B' }}>
                                  <Text style={{ color: '#FFFFFF', textAlign: 'right', fontSize: 12, fontWeight: 'bold' }}>
                                    {match.home_team || '—'} {match.home_score ?? '—'} - {match.away_score ?? '—'} {match.away_team || '—'}
                                  </Text>
                                  <Text style={{ color: MUTED, textAlign: 'right', fontSize: 10, marginTop: 4 }}>
                                    {match.date || 'التاريخ غير متوفر'} • {match.league_name || ''}
                                  </Text>
                                  <Text style={{ color: MUTED, textAlign: 'right', fontSize: 10, marginTop: 3 }}>
                                    الدقائق: {match.mins_played ?? '—'} • الأهداف: {match.goals ?? 0} • التمريرات الحاسمة: {match.assists ?? 0}
                                  </Text>
                                </View>
                              ))
                            ) : (
                              <Text style={{ color: MUTED, textAlign: 'right', fontSize: 12 }}>لا تتوفر مباريات حديثة لهذا اللاعب.</Text>
                            )}
                          </View>
                        </>
                      ) : null}
                    </View>
                  ) : null}
                </>
              ) : null}
            </View>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={{ width: '100%', marginTop: 12, paddingBottom: 25 }}>
      <View style={{
        backgroundColor: '#10271A',
        borderRadius: 22,
        padding: 22,
        borderWidth: 1,
        borderColor: '#176638',
        alignItems: 'center',
        marginBottom: 15,
      }}>
        <View style={{
          width: 72,
          height: 72,
          borderRadius: 22,
          backgroundColor: '#153D27',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 13,
        }}>
          <Text style={{ fontSize: 38 }}>👤</Text>
        </View>
        <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '900' }}>
          حسابي
        </Text>
        <Text style={{ color: GREEN, fontSize: 13, fontWeight: '800', marginTop: 7 }}>
          شرارة سبورت DZ
        </Text>
        <Text style={{
          color: '#B0C0B5',
          fontSize: 12,
          textAlign: 'center',
          marginTop: 10,
          lineHeight: 21,
        }}>
          مساحتك الشخصية لمتابعة تجربتك الرياضية
        </Text>
        <View style={{
          backgroundColor: '#153D27',
          borderRadius: 20,
          paddingVertical: 9,
          paddingHorizontal: 17,
          marginTop: 15,
          borderWidth: 1,
          borderColor: '#287A45',
        }}>
          <Text style={{ color: GREEN, fontSize: 12, fontWeight: '900' }}>
            ⭐ عضوية شرارة Premium — قريباً
          </Text>
        </View>
      </View>

      <View style={{
        backgroundColor: PANEL,
        borderRadius: 18,
        padding: 17,
        borderWidth: 1,
        borderColor: '#253B2D',
        marginBottom: 12,
      }}>
        <Text style={{ color: GREEN, fontSize: 15, fontWeight: '900', textAlign: 'right' }}>
          🌐 لغة التطبيق
        </Text>
        <Text style={{ color: MUTED, fontSize: 11, textAlign: 'right', marginTop: 5, marginBottom: 14 }}>
          اختر اللغة المفضلة لديك
        </Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 7 }}>
          {[
            { code: 'ar', label: 'العربية' },
            { code: 'fr', label: 'Français' },
            { code: 'en', label: 'English' }
          ].map(item => (
            <TouchableOpacity
              key={item.code}
              onPress={() => setLanguage(item.code)}
              style={{
                flex: 1,
                backgroundColor: language === item.code ? '#153D27' : '#0B120E',
                borderWidth: 1,
                borderColor: language === item.code ? GREEN : '#26372D',
                paddingVertical: 13,
                borderRadius: 11,
                alignItems: 'center',
              }}
            >
              <Text style={{
                color: language === item.code ? GREEN : '#FFFFFF',
                fontWeight: '900',
                fontSize: 12,
              }}>
                {item.label}
              </Text>
              {language === item.code ? (
                <Text style={{ color: GREEN, fontSize: 10, marginTop: 4 }}>✓ محددة</Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={{
        backgroundColor: PANEL,
        borderRadius: 18,
        padding: 17,
        borderWidth: 1,
        borderColor: '#253B2D',
        marginBottom: 12,
      }}>
        <Text style={{ color: GREEN, fontSize: 15, fontWeight: '900', textAlign: 'right' }}>
          🔊 إعدادات الصوت
        </Text>
        <Text style={{ color: MUTED, fontSize: 11, textAlign: 'right', marginTop: 5, marginBottom: 13 }}>
          التحكم في أصوات التنبيهات
        </Text>
        <TouchableOpacity
          onPress={() => setSoundEnabled(v => !v)}
          style={{
            backgroundColor: soundEnabled ? '#153D27' : '#241C1C',
            padding: 14,
            borderRadius: 12,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: soundEnabled ? '#287A45' : '#573333',
          }}
        >
          <Text style={{
            color: soundEnabled ? GREEN : '#FFAAAA',
            fontWeight: '900',
            fontSize: 13,
          }}>
            {soundEnabled ? '🔊 الصوت مفعّل' : '🔇 الصوت مكتوم'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{
        backgroundColor: PANEL,
        borderRadius: 18,
        padding: 17,
        borderWidth: 1,
        borderColor: '#253B2D',
        marginBottom: 12,
      }}>
        <Text style={{ color: GREEN, fontSize: 15, fontWeight: '900', textAlign: 'right' }}>
          🔔 الإشعارات
        </Text>
        <View style={{
          backgroundColor: '#0B120E',
          borderRadius: 11,
          padding: 13,
          marginTop: 12,
        }}>
          <Text style={{ color: '#FFFFFF', fontSize: 12, textAlign: 'right', fontWeight: '800' }}>
            حالة خدمة الإشعارات
          </Text>
          <Text style={{
            color: MUTED,
            fontSize: 12,
            textAlign: 'right',
            marginTop: 8,
            lineHeight: 20,
          }}>
            {pushStatus}
          </Text>
        </View>
        <Text style={{
          color: MUTED,
          fontSize: 10,
          textAlign: 'right',
          marginTop: 10,
          lineHeight: 18,
        }}>
          الإشعارات التلقائية للأهداف تحتاج ربط خادم الإرسال.
        </Text>
      </View>

      <View style={{
        backgroundColor: '#0D1711',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#253B2D',
        alignItems: 'center',
      }}>
        <Text style={{ color: GREEN, fontSize: 13, fontWeight: '900' }}>
          شرارة سبورت DZ ⚽
        </Text>
        <Text style={{ color: MUTED, fontSize: 11, marginTop: 7 }}>
          منصتك لمتابعة كرة القدم والبطولات
        </Text>
        <Text style={{ color: '#64766A', fontSize: 10, marginTop: 9 }}>
          جميع الحقوق محفوظة © Charara Sport DZ
        </Text>
      </View>
    </View>
  );
};

const ShararaAIPage = ({ shararaAIMessages, shararaAIMessage, setShararaAIMessage, shararaAILoading, onSend }) => (
  <View style={{ flex: 1, minHeight: 540 }}>
    <Image source={require('./assets/charara-rooms/sharara-ai-cover.png')} style={{ width: '100%', height: 165, borderRadius: 18, marginBottom: 14 }} resizeMode="cover" />
    <View style={{
      backgroundColor: '#10251A',
      borderRadius: 20,
      padding: 18,
      marginBottom: 15,
      borderWidth: 1,
      borderColor: '#267A46',
    }}>
      <Text style={{ color: GREEN, fontSize: 23, fontWeight: '900', textAlign: 'center' }}>
        ⚡ شرارة AI
      </Text>
      <Text style={{ color: '#FFFFFF', fontSize: 13, textAlign: 'center', marginTop: 8 }}>
        مساعدك الرياضي الذكي
      </Text>
      <Text style={{ color: MUTED, fontSize: 11, textAlign: 'center', marginTop: 5 }}>
        اسأل عن المباريات والنتائج والبطولات والإحصائيات
      </Text>
    </View>

    <ScrollView
      style={{ flex: 1, backgroundColor: '#0D1510', borderRadius: 16, padding: 12 }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }}
      keyboardShouldPersistTaps="handled"
    >
      {shararaAIMessages.length === 0 ? (
        <View style={{ alignItems: 'center', paddingVertical: 45 }}>
          <Text style={{ fontSize: 42 }}>⚽</Text>
          <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 16, marginTop: 12 }}>
            مرحباً بك في شرارة AI
          </Text>
          <Text style={{ color: MUTED, textAlign: 'center', fontSize: 12, marginTop: 8 }}>
            اسأل شرارة AI وسيجيبك عن عالم كرة القدم.
          </Text>
          <Text style={{ color: '#D6A84B', textAlign: 'center', fontSize: 10, marginTop: 12 }}>
            مساعدك الرياضي جاهز للمحادثة.
          </Text>
        </View>
      ) : (
        shararaAIMessages.map((item, index) => (
          <View
            key={index}
            style={{
              alignSelf: item.role === 'user' ? 'flex-start' : 'flex-end',
              backgroundColor: item.role === 'user' ? '#153D27' : '#202B24',
              borderRadius: 14,
              padding: 12,
              marginVertical: 5,
              maxWidth: '88%',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 13, lineHeight: 21 }}>
              {item.text}
            </Text>
          </View>
        ))
      )}
    </ScrollView>

    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 8 }}>
      <TextInput
        value={shararaAIMessage}
        onChangeText={setShararaAIMessage}
        placeholder="اكتب سؤالك الرياضي..."
        placeholderTextColor={MUTED}
        editable={!shararaAILoading}
        multiline
        style={{
          flex: 1,
          backgroundColor: '#17231B',
          color: '#FFFFFF',
          borderRadius: 13,
          paddingHorizontal: 14,
          paddingVertical: 12,
          minHeight: 48,
          maxHeight: 100,
          textAlign: 'right',
          borderWidth: 1,
          borderColor: '#31533B',
        }}
      />
      <TouchableOpacity
        disabled={!shararaAIMessage.trim() || shararaAILoading}
        onPress={onSend}
        style={{
          backgroundColor: shararaAIMessage.trim() ? GREEN : '#35443A',
          borderRadius: 13,
          paddingHorizontal: 17,
          paddingVertical: 15,
        }}
      >
        <Text style={{ color: '#07110A', fontWeight: '900' }}>{shararaAILoading ? '...' : 'إرسال'}</Text>
      </TouchableOpacity>
    </View>
  </View>
);


const ShararaNewsPage = ({ articles, loading, error, onRefresh }) => (
  <View style={{ flex: 1, paddingBottom: 20 }}>
    <View style={{
      backgroundColor: '#10251A',
      borderRadius: 18,
      padding: 18,
      marginBottom: 15,
      borderWidth: 1,
      borderColor: '#267A46',
    }}>
      <Text style={{ color: GREEN, fontSize: 23, fontWeight: '900', textAlign: 'center' }}>
        📰 أخبار شرارة
      </Text>
      <Text style={{ color: '#FFFFFF', fontSize: 12, textAlign: 'center', marginTop: 8 }}>
        تحليلات كروية ينشئها شرارة AI تلقائياً
      </Text>
      <Text style={{ color: MUTED, fontSize: 10, textAlign: 'center', marginTop: 5 }}>
        المحتوى تحليل ذكي وليس خبراً صحفياً مستقلاً
      </Text>
    </View>

    <TouchableOpacity
      onPress={onRefresh}
      disabled={loading}
      style={{ backgroundColor: '#203D2A', borderRadius: 12, padding: 12, alignItems: 'center', marginBottom: 14 }}
    >
      <Text style={{ color: GREEN, fontWeight: '900' }}>
        {loading ? 'جارٍ تحديث الأخبار...' : '↻ تحديث الأخبار'}
      </Text>
    </TouchableOpacity>

    {error ? (
      <Text style={{ color: '#FFB36B', textAlign: 'center', marginBottom: 12 }}>{error}</Text>
    ) : null}

    {loading && articles.length === 0 ? (
      <Text style={{ color: MUTED, textAlign: 'center', padding: 25 }}>جارٍ تحميل أخبار شرارة...</Text>
    ) : articles.length === 0 ? (
      <View style={{ backgroundColor: '#111A15', borderRadius: 15, padding: 22, alignItems: 'center' }}>
        <Text style={{ fontSize: 34 }}>⚽</Text>
        <Text style={{ color: '#FFFFFF', fontWeight: '900', marginTop: 10 }}>لا توجد تحليلات منشورة بعد</Text>
        <Text style={{ color: MUTED, textAlign: 'center', fontSize: 11, marginTop: 7 }}>
          ستظهر هنا تحليلات المباريات المنتهية عند توفر بياناتها.
        </Text>
      </View>
    ) : (
      <ScrollView showsVerticalScrollIndicator={false}>
        {articles.map((article, index) => (
          <View key={article.id || index} style={{
            backgroundColor: '#111A15',
            borderRadius: 16,
            padding: 15,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: '#294735',
          }}>
            <Text style={{ color: GREEN, fontSize: 10, fontWeight: '900', marginBottom: 8 }}>
              ⚡ تحليل من شرارة AI
            </Text>
            <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '900', textAlign: 'right', lineHeight: 25 }}>
              {article.title}
            </Text>
            <Text style={{ color: '#C7D5CB', fontSize: 12, textAlign: 'right', lineHeight: 21, marginTop: 9 }}>
              {article.summary}
            </Text>
            <View style={{ height: 1, backgroundColor: '#294735', marginVertical: 12 }} />
            <Text style={{ color: '#E2EAE4', fontSize: 13, textAlign: 'right', lineHeight: 24 }}>
              {article.body}
            </Text>
            <Text style={{ color: MUTED, fontSize: 10, textAlign: 'right', marginTop: 12 }}>
              {article.created_at ? new Date(article.created_at).toLocaleString('ar-DZ') : ''}
            </Text>
          </View>
        ))}
      </ScrollView>
    )}
  </View>
);

const SectionTitle = ({ title, action }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {action ? (
      <Text style={styles.action}>{action}</Text>
    ) : null}
  </View>
);

const VARPage = ({ matches, varMedia, setVarMedia, varCase, setVarCase, varSelectedMatch, setVarSelectedMatch, varAnalyzing, setVarAnalyzing }) => {
  const varCases = ['تسلل', 'ركلة جزاء', 'لمسة يد', 'خطأ', 'بطاقة', 'هدف'];

  const liveVarMatches = matches.filter(match =>
    /الشوط الأول|الشوط الثاني|وقت إضافي|ركلات الترجيح|مباشرة/.test(String(match.status || ''))
  );

  const pickVarMedia = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert('إذن الوصول', 'اسمح للتطبيق بالوصول إلى الصور لاختيار لقطات VAR.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 5,
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedImages = result.assets.slice(0, 5).map((asset, index) => ({
          uri: asset.uri,
          type: 'image',
          name: asset.fileName || 'لقطة ' + (index + 1),
          mimeType: asset.mimeType || 'image/jpeg',
          size: asset.fileSize || 0,
        }));

        setVarMedia(selectedImages);
      }
    } catch (error) {
      Alert.alert('خطأ', String(error.message || error));
    }
  };

  const analyzeVarMedia = async () => {
    if (!Array.isArray(varMedia) || varMedia.length === 0) {
      Alert.alert('VAR الذكي', 'اختر صورة واحدة على الأقل أولاً.');
      return;
    }

    if (varAnalyzing) return;

    if (varMedia.length > 5) {
      Alert.alert('عدد الصور كبير', 'يمكنك اختيار 5 صور كحد أقصى.');
      return;
    }

    const maxImageSize = 10 * 1024 * 1024;
    const maxTotalSize = 25 * 1024 * 1024;
    const totalSize = varMedia.reduce((total, item) => total + (item.size || 0), 0);

    if (varMedia.some(item => (item.size || 0) > maxImageSize)) {
      Alert.alert('حجم الصورة كبير', 'الحد الأقصى لكل صورة هو 10 ميغابايت.');
      return;
    }

    if (totalSize > maxTotalSize) {
      Alert.alert('حجم الصور كبير', 'الحد الأقصى لمجموع الصور هو 25 ميغابايت.');
      return;
    }

    const caseMap = {
      'تسلل': 'offside',
      'ركلة جزاء': 'penalty',
      'لمسة يد': 'handball',
      'خطأ': 'foul',
      'بطاقة': 'card',
      'هدف': 'goal',
    };

    try {
      setVarAnalyzing(true);

      const formData = new FormData();

      varMedia.forEach((item, index) => {
        formData.append('files', {
          uri: item.uri,
          name: item.name || ('frame-' + (index + 1) + '.jpg'),
          type: item.mimeType || 'image/jpeg',
        });
      });

      formData.append('caseType', caseMap[varCase] || 'offside');

      const response = await fetch(
        'https://charara-var-ai.hasnnoui73.workers.dev/analyze',
        {
          method: 'POST',
          body: formData,
        }
      );

      const data = await response.json();

      if (response.ok && data.success && data.analysis) {
        const analysis = data.analysis;
        const evidence = Array.isArray(analysis.evidence)
          ? analysis.evidence.map((item, index) => (index + 1) + '. ' + item).join('\n')
          : 'لا توجد أدلة إضافية';

        const limitations = Array.isArray(analysis.limitations)
          ? analysis.limitations.map(item => '• ' + item).join('\n')
          : 'غير محدد';

        Alert.alert(
          '🤖 نتيجة تحليل VAR الذكي',
          'عدد الصور المحللة: ' + varMedia.length +
          '\n\nالملاحظة البصرية:\n' + (analysis.observation || 'غير متوفرة') +
          '\n\nالأدلة:\n' + evidence +
          '\n\nالقيود:\n' + limitations +
          '\n\nالتقييم:\n' + (analysis.assessment || 'غير متوفر') +
          '\n\nدرجة الثقة: ' + (analysis.confidence || 'غير محددة') +
          '\n\nالخلاصة: ' + (analysis.verdict || 'غير كافٍ للحسم') +
          '\n\n⚠️ تحليل مساعد غير رسمي، وليس قرار تحكيم معتمداً.'
        );
      } else {
        Alert.alert(
          'تعذر تحليل اللقطات',
          (data.error || 'حدث خطأ أثناء التحليل.') +
          (data.details ? '\n\nتفاصيل Google: ' + data.details : '')
        );
      }
    } catch (error) {
      Alert.alert('خطأ في الاتصال', String(error.message || error));
    } finally {
      setVarAnalyzing(false);
    }
  };

  return (
    <>
      <Image source={require('./assets/charara-rooms/var-cover.png')} style={{ width: '100%', height: 165, borderRadius: 18, marginBottom: 14 }} resizeMode="cover" />
      <View style={{ backgroundColor: '#10291A', borderRadius: 20, padding: 18, marginBottom: 18, borderWidth: 1, borderColor: '#24613A' }}>
        <Text style={{ color: GREEN, fontSize: 25, fontWeight: '900', textAlign: 'center' }}>🎥 VAR الذكي</Text>
        <Text style={{ color: '#DCECE0', fontSize: 13, textAlign: 'center', marginTop: 9, lineHeight: 23 }}>
          مساعد لتحليل اللقطات والحالات التحكيمية في كرة القدم
        </Text>
        <Text style={{ color: '#A9BCAF', fontSize: 11, textAlign: 'center', marginTop: 8 }}>
          أداة مساعدة وليست بديلاً عن حكم الفيديو الرسمي
        </Text>
      </View>

      <SectionTitle title="1. اختر اللقطة للتحليل" />

      <TouchableOpacity
        onPress={pickVarMedia}
        style={{ backgroundColor: '#153D27', borderRadius: 14, padding: 17, alignItems: 'center', marginBottom: 12 }}
      >
        <Text style={{ color: GREEN, fontSize: 17, fontWeight: '900' }}>＋ اختيار حتى 5 صور متتابعة</Text>
        <Text style={{ color: '#C5D8CB', fontSize: 11, marginTop: 6 }}>اختر صور الهجمة بالترتيب الزمني</Text>
      </TouchableOpacity>

      {varMedia.length > 0 ? (
        <View style={{ backgroundColor: PANEL, borderRadius: 14, padding: 12, marginBottom: 16 }}>
          <Text style={{ color: GREEN, fontWeight: '900', textAlign: 'center', marginBottom: 12 }}>
            اللقطات المختارة ({varMedia.length}/5)
          </Text>
          {varMedia.map((item, index) => (
            <View key={item.uri} style={{ marginBottom: 14, borderBottomWidth: index < varMedia.length - 1 ? 1 : 0, borderBottomColor: '#28543A', paddingBottom: 12 }}>
              <Text style={{ color: GREEN, fontWeight: '900', marginBottom: 7, textAlign: 'center' }}>
                اللقطة رقم {index + 1}
              </Text>
              <Image source={{ uri: item.uri }} style={{ width: '100%', height: 170, borderRadius: 10, resizeMode: 'contain', backgroundColor: '#000000' }} />
              <Text numberOfLines={1} style={{ color: '#DCECE0', textAlign: 'center', marginTop: 8 }}>{item.name}</Text>
              <TouchableOpacity
                onPress={() => setVarMedia(current => current.filter((_, i) => i !== index))}
                style={{ padding: 9, alignItems: 'center' }}
              >
                <Text style={{ color: '#FF7777', fontWeight: '800' }}>إزالة هذه اللقطة</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : null}

      <SectionTitle title="2. نوع الحالة التحكيمية" />
      <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', marginBottom: 16 }}>
        {varCases.map(item => (
          <TouchableOpacity
            key={item}
            onPress={() => setVarCase(item)}
            style={{
              backgroundColor: varCase === item ? '#15532E' : PANEL,
              borderColor: varCase === item ? GREEN : '#28543A',
              borderWidth: 1,
              borderRadius: 20,
              paddingHorizontal: 15,
              paddingVertical: 10,
              margin: 4,
            }}
          >
            <Text style={{ color: varCase === item ? GREEN : '#FFFFFF', fontWeight: '800' }}>{item}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <SectionTitle title="3. اختر مباراة جارية (اختياري)" />
      {liveVarMatches.length > 0 ? liveVarMatches.map((match, index) => (
        <TouchableOpacity
          key={match.url || index}
          onPress={() => setVarSelectedMatch(match.url)}
          style={{
            backgroundColor: varSelectedMatch === match.url ? '#153D27' : PANEL,
            borderColor: varSelectedMatch === match.url ? GREEN : '#28543A',
            borderWidth: 1,
            borderRadius: 12,
            padding: 13,
            marginBottom: 9,
          }}
        >
          <Text style={{ color: '#FFFFFF', textAlign: 'center', fontWeight: '900' }}>
            {match.home}  -  {match.away}
          </Text>
          <Text style={{ color: GREEN, textAlign: 'center', fontSize: 11, marginTop: 5 }}>
            {match.status} {match.score ? ' · ' + match.score.join(' - ') : ''}
          </Text>
        </TouchableOpacity>
      )) : (
        <View style={{ backgroundColor: PANEL, borderRadius: 12, padding: 15, marginBottom: 14 }}>
          <Text style={{ color: MUTED, textAlign: 'center', fontSize: 12 }}>
            لا توجد مباراة جارية متاحة حاليًا في بيانات التطبيق
          </Text>
        </View>
      )}

      <TouchableOpacity
        onPress={analyzeVarMedia}
        disabled={varMedia.length === 0 || varAnalyzing}
        style={{ backgroundColor: varMedia.length > 0 ? '#087A48' : '#25352A', borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 18 }}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '900' }}>{varAnalyzing ? 'جارٍ إرسال اللقطة...' : 'إرسال اللقطة إلى VAR'}</Text>
        {varMedia.length === 0 ? <Text style={{ color: '#B9C9BE', fontSize: 10, marginTop: 5 }}>اختر حتى 5 صور بالترتيب الزمني</Text> : null}
      </TouchableOpacity>
    </>
  );
};

export default function App() {
  useEffect(() => {
    mobileAds().initialize().catch(error => {
      console.log('تعذر تهيئة AdMob:', error);
    });
  }, []);

  const [tab, setTab] = useState('الرئيسية');
  const [shararaAIMessage, setShararaAIMessage] = useState('');
  const [shararaAIMessages, setShararaAIMessages] = useState([]);
  const [shararaAILoading, setShararaAILoading] = useState(false);
  const [language, setLanguage] = useState("ar");
  const languageLoadedRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    const loadLanguage = async () => {
      try {
        const saved = await AsyncStorage.getItem("chararaLanguage");
        if (mounted && ["ar", "fr", "en"].includes(saved)) {
          setLanguage(saved);
        }
      } catch (error) {
        console.log("تعذر تحميل اللغة:", error);
      } finally {
        if (mounted) languageLoadedRef.current = true;
      }
    };
    loadLanguage();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    NavigationBar.setButtonStyleAsync("light").catch(() => {});
    NavigationBar.setBackgroundColorAsync("#070B09").catch(() => {});
    NavigationBar.setBorderColorAsync("#070B09").catch(() => {});
  }, []);

  useEffect(() => {
    if (!languageLoadedRef.current) return;
    AsyncStorage.setItem("chararaLanguage", language)
      .catch(error => console.log("تعذر حفظ اللغة:", error));
  }, [language]);

  const [category, setCategory] = useState('الكل');
  const [matches, setMatches] = useState([]);
  const [newsArticles, setNewsArticles] = useState([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState('');
  const newsPublishInProgressRef = useRef(false);
  const newsPublishSignatureRef = useRef('');
  const [favoriteTeams, setFavoriteTeams] = useState([]);
  const [varMedia, setVarMedia] = useState([]);
  const [varCase, setVarCase] = useState('تسلل');
  const [varSelectedMatch, setVarSelectedMatch] = useState(null);
  const [varAnalyzing, setVarAnalyzing] = useState(false);


  const toggleFavoriteTeam = async (teamName) => {
    const name = String(teamName || '').trim();
    if (!name) return;

    const updated = favoriteTeams.includes(name)
      ? favoriteTeams.filter(team => team !== name)
      : [...favoriteTeams, name];

    setFavoriteTeams(updated);

    try {
      await AsyncStorage.setItem(
        'chararaFavoriteTeams',
        JSON.stringify(updated)
      );
    } catch (error) {
      console.log('تعذر حفظ المفضلة:', error);
    }
  };

  const favoritesLoadedRef = useRef(false);

  useEffect(() => {
    let mounted = true;

    const loadFavoriteTeams = async () => {
      try {
        const saved = await AsyncStorage.getItem('chararaFavoriteTeams');
        if (mounted && saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setFavoriteTeams(parsed);
        }
      } catch (error) {
        console.log('تعذر تحميل الفرق المفضلة:', error);
      } finally {
        if (mounted) favoritesLoadedRef.current = true;
      }
    };

    loadFavoriteTeams();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!favoritesLoadedRef.current) return;

    AsyncStorage.setItem(
      'chararaFavoriteTeams',
      JSON.stringify(favoriteTeams)
    ).catch(error => console.log('تعذر حفظ الفرق المفضلة:', error));
  }, [favoriteTeams]);

  const [matchesLoading, setMatchesLoading] = useState(false);
  const [matchesError, setMatchesError] = useState('');
  const [matchDay, setMatchDay] = useState('today');
  const [selectedLeagueFilter, setSelectedLeagueFilter] = useState('الكل');
  const [selectedMatchStatusFilter, setSelectedMatchStatusFilter] = useState('all');
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [openedMatchSections, setOpenedMatchSections] = useState({});

  useEffect(() => {
    setOpenedMatchSections({});
  }, [selectedMatch?.url]);
  const [matchStats, setMatchStats] = useState([]);
  const [matchEvents, setMatchEvents] = useState([]);
  const [matchLineups, setMatchLineups] = useState([]);
  const [matchPlayerRatings, setMatchPlayerRatings] = useState([]);
  const [playersLoading, setPlayersLoading] = useState(false);
  const [lineupsLoading, setLineupsLoading] = useState(false);
  const [lineupsError, setLineupsError] = useState('');
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState('');
  const [fixtureStatus, setFixtureStatus] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pushStatus, setPushStatus] = useState('لم يتم التسجيل بعد');
  const previousEventsRef = useRef({});
  const matchesRequestInProgressRef = useRef(false);
  const liveUpdateInProgressRef = useRef(false);
  const currentFixtureIdRef = useRef(null);
  const currentFixtureTeamsRef = useRef({ homeId: null, awayId: null });
  const currentFixtureApiRef = useRef('');
  const matchRequestIdRef = useRef(0);
  const activeMatchUrlRef = useRef(null);
  const fixturesCacheRef = useRef({});
  const [selectedBroadcastCountry, setSelectedBroadcastCountry] = useState('الجزائر');
  const [streamUrl, setStreamUrl] = useState('');
  const [internalMatchUrl, setInternalMatchUrl] = useState('');
  const videoViewRef = useRef(null);
  const player = useVideoPlayer(null);


  useEffect(() => {
    let mounted = true;

    const registerForPushNotifications = async () => {
      try {
        await Notifications.setNotificationChannelAsync('match-alerts', {
          name: 'تنبيهات المباريات',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#00E676',
        });

        let permission = await Notifications.getPermissionsAsync();

        if (!permission.granted) {
          permission = await Notifications.requestPermissionsAsync();
        }

        if (!permission.granted) {
          if (mounted) setPushStatus('إذن الإشعارات غير ممنوح');
          return;
        }

        const projectId =
          Constants.easConfig?.projectId ||
          Constants.expoConfig?.extra?.eas?.projectId;

        if (!projectId) {
          if (mounted) setPushStatus('معرّف المشروع غير متوفر');
          return;
        }

        const savedToken = await AsyncStorage.getItem('expoPushToken');

        if (savedToken) {
          if (mounted) setPushStatus('تم تسجيل الإشعارات على الجهاز');
          return;
        }

        const tokenResult = await Notifications.getExpoPushTokenAsync({
          projectId,
        });

        await AsyncStorage.setItem('expoPushToken', tokenResult.data);

        if (mounted) setPushStatus('تم تسجيل الإشعارات على الجهاز');
      } catch (error) {
        if (mounted) setPushStatus('خطأ: ' + (error?.message || String(error)));
        console.log('Push registration error:', error);
      }
    };

    registerForPushNotifications();

    return () => {
      mounted = false;
    };
  }, []);

  const speakMatchAlert = (message) => {
    if (!soundEnabled) return;
    Speech.stop();
    Speech.speak(message, {
      language: 'ar',
      rate: 0.95,
      pitch: 1.0,
    });
  };

  const tabs = [
    'الرئيسية',
    'المباريات',
    'شرارة AI',
    'أخبار شرارة',
    'VAR الذكي',
    'توقعات شرارة',
    'المفضلة',
    'البث المباشر',
    'البطولات',
    'حسابي',
  ];

  const categories = ['الكل', 'مباشر', 'اليوم', 'غداً'];

  const API_URL = 'https://charara-sport-api.hasnnoui73.workers.dev/';
  const STATS_API_URL = 'https://charara-standings-api.hasnnoui73.workers.dev/';
  const AFCON_API_URL = 'https://charara-sport-standings-api.hasnnoui73.workers.dev/';
  const MATCHES_API_URL = 'https://charara-matches-api.hasnnoui73.workers.dev/';
  const SHARARA_AI_URL = 'https://sharara-ai-brain.hasnnoui73.workers.dev';

  const loadShararaNews = async (showLoading = false) => {
    if (showLoading) setNewsLoading(true);
    try {
      const response = await fetch(`${SHARARA_AI_URL}/news`);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'تعذر تحميل أخبار شرارة');
      }
      setNewsArticles(Array.isArray(data.articles) ? data.articles : []);
      setNewsError('');
    } catch (error) {
      setNewsError('تعذر تحميل أخبار شرارة. تحقق من الاتصال بالإنترنت.');
      console.log('Sharara news error:', error.message);
    } finally {
      if (showLoading) setNewsLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'أخبار شرارة') {
      loadShararaNews(true);
    }
  }, [tab]);

  const findMatchingFixture = async (home, away, date, localTime) => {
    try {
      const needsPreviousUtcDate = /^00:/.test(String(localTime || ''));
      let expectedUtcDate = date;
      let fixtures = fixturesCacheRef.current[date];

      if (!fixtures) {
        const response = await fetch(`${STATS_API_URL}fixtures?date=${date}`);
        if (!response.ok) return null;

        const data = await response.json();
        fixtures = data.data?.response || [];
        fixturesCacheRef.current[date] = fixtures;
      }

      if (needsPreviousUtcDate) {
        const previousDate = new Date(`${date}T00:00:00Z`);
        previousDate.setUTCDate(previousDate.getUTCDate() - 1);
        const previousDateKey = previousDate.toISOString().slice(0, 10);
        expectedUtcDate = previousDateKey;
        let previousFixtures = fixturesCacheRef.current[previousDateKey];

        if (!previousFixtures) {
          const previousResponse = await fetch(`${STATS_API_URL}fixtures?date=${previousDateKey}`);
          if (previousResponse.ok) {
            const previousData = await previousResponse.json();
            previousFixtures = previousData.data?.response || [];
            fixturesCacheRef.current[previousDateKey] = previousFixtures;
          } else {
            previousFixtures = [];
          }
        }

        const uniqueFixtures = new Map();
        for (const item of [...fixtures, ...previousFixtures]) {
          const fixtureId = item.fixture?.id;
          if (fixtureId != null && !uniqueFixtures.has(fixtureId)) {
            uniqueFixtures.set(fixtureId, item);
          }
        }
        fixtures = [...uniqueFixtures.values()];
      }

      const timeMatch = String(localTime || '').match(/^([01][0-9]|2[0-3]):([0-5][0-9])$/);
      const targetMinutesUtc = timeMatch
        ? (Number(timeMatch[1]) * 60 + Number(timeMatch[2]) - 60 + 1440) % 1440
        : null;

      const aliases = {
  'لاتسيو': ['Lazio'],
  'إلتشي': ['Elche'],
  'صن داونز': ['Mamelodi Sundowns'],
  'رايو فاييكانو': ['Rayo Vallecano'],
  'الدفاع الحسني الجديدي': ['Difaa EL Jadida'],
        'ميلان': ['AC Milan'],
        'ريال مدريد': ['Real Madrid'],
        'فالنسيا': ['Valencia'],
        'فيرينتسفاروشي': ['Ferencvarosi TC', 'Ferencvárosi TC'],
        'كريستال بالاس': ['Crystal Palace'],
        'هوفنهايم': ['1899 Hoffenheim', 'Hoffenheim'],
        'ريال سوسيداد': ['Real Sociedad'],
        'أولمبيك ليون': ['Lyon', 'Olympique Lyonnais'],
        'ألكمار': ['AZ Alkmaar'],
      'خيتافي': ['Getafe'],
      'برايتون': ['Brighton'],
        'يوفنتوس': ['Juventus'],
        'باير ليفركوزن': ['Bayer Leverkusen'],
        'أولمبيك مارسيليا': ['Marseille', 'Olympique Marseille'],
        'الجيش الملكي': ['FAR Rabat', 'FAR'],
        'الرجاء البيضاوي': ['Raja Casablanca', 'Raja CA'],
        'برشلونة': ['Barcelona', 'FC Barcelona'],
        'اتحاد طنجة': ['Ittihad Tanger', 'Ittihad Tangier'],
        'لايبزيج': ['RB Leipzig', 'Leipzig'],
        'مانشستر سيتي': ['Manchester City'],
        'لانس': ['Lens'],
        'كومو': ['Como'],
        'بوروسيا دورتموند': ['Borussia Dortmund', 'Dortmund'],
        'ريال بيتيس': ['Real Betis'],
        'سلافيا براغ': ['Slavia Praha', 'Slavia Prague'],
        'أرسنال': ['Arsenal'],
        'آيندهوفن': ['PSV Eindhoven', 'PSV'],
        'كلوب بروج': ['Club Brugge KV', 'Club Brugge'],
        'بورتو': ['FC Porto', 'Porto'],
        'نابولي': ['Napoli'],
        'غلطة سراي': ['Galatasaray'],
        'شتوتجارت': ['VfB Stuttgart', 'Stuttgart'],
        'أتلتيكو مدريد': ['Atletico Madrid', 'Atlético Madrid'],
        'بايرن ميونخ': ['Bayern München', 'Bayern Munich'],
        'اتحاد العاصمة': ['USM Alger'],
        'مولودية الجزائر': ['MC Alger', 'Mouloudia Club d Alger'],
        'الاتحاد': ['Al-Ittihad FC'],
        'الحزم': ['Al-Hazm', 'Al Hazem'],
        'النصر': ['Al-Nassr', 'Al Nassr'],
        'نيوم': ['NEOM'],
        'إيفرتون': ['Everton'],
        'كوفنتري سيتي': ['Coventry', 'Coventry City'],
        'إشبيلية': ['Sevilla'],
        'ألافيس': ['Alaves', 'Deportivo Alaves'],
        'جنوى': ['Genoa'],
        'سندرلاند': ['Sunderland'],
        'تشيلسي': ['Chelsea'],
        'إبسويتش تاون': ['Ipswich', 'Ipswich Town'],
        'بورنموث': ['Bournemouth', 'AFC Bournemouth'],
        'ليفربول': ['Liverpool'],
        'برينتفورد': ['Brentford'],
        'كولن': ['1. FC Köln', 'FC Koln', 'Koln'],
        'مانشستر يونايتد': ['Manchester United'],
        'أستون فيلا': ['Aston Villa'],
        'إنتر ميلان': ['Inter', 'Internazionale'],
        'فياريال': ['Villarreal'],
        'سيلتا فيجو': ['Celta Vigo', 'Celta de Vigo'],
        'ليفانتي': ['Levante UD'],
        'فيورنتينا': ['Fiorentina']
      };

      const normalize = value =>
        String(value || '')
          .trim()
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]/g, '');

      const matchesName = (apiName, appName) => {
        const options = [appName, ...(aliases[appName] || [])];
        const apiNormalized = normalize(apiName);

        return Boolean(apiNormalized) &&
          options.some(name => normalize(name) === apiNormalized);
      };

      const candidates = fixtures.filter(item => {
        const homeName = item.teams?.home?.name || '';
        const awayName = item.teams?.away?.name || '';
        const competition =
          `${item.league?.name || ''} ${homeName} ${awayName}`;
        if (targetMinutesUtc !== null) {
          const kickoff = item.fixture?.date;
          if (kickoff == null || kickoff === '') return false;
          const kickoffDate = new Date(kickoff);
          if (Number.isNaN(kickoffDate.getTime())) return false;
          const fixtureUtcDate = kickoffDate.toISOString().slice(0, 10);
          if (fixtureUtcDate !== expectedUtcDate) return false;
          const fixtureMinutesUtc = kickoffDate.getUTCHours() * 60 + kickoffDate.getUTCMinutes();
          const difference = Math.abs(fixtureMinutesUtc - targetMinutesUtc);
          if (Math.min(difference, 1440 - difference) > 15) return false;
        }

        if (/\bu[- ]?(?:16|17|18|19|20|21|23)\b|\b(?:youth|women|woman|feminine|reserve|reserves|academy|II|III|B)\b|\bW\b/i.test(competition)) {
          return false;
        }

        return matchesName(homeName, home) &&
          matchesName(awayName, away);
      });

      return candidates.length === 1 ? candidates[0] : null;
    } catch (error) {
      console.log('Fixture matching error:', error.message);
      return null;
    }
  };


  const getDateForMatchDay = (day) => {
  const date = new Date();

  if (day === 'yesterday') {
    date.setDate(date.getDate() - 1);
  } else if (day === 'tomorrow') {
    date.setDate(date.getDate() + 1);
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const dayNumber = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${dayNumber}`;
};

const fetchMatches = async (day = 'today') => {
  if (matchesRequestInProgressRef.current) return;

  matchesRequestInProgressRef.current = true;
  setMatchesLoading(true);
  setMatchesError('');

  try {
    const targetDate = getDateForMatchDay(day);
    let sportApiMatches = [];
    let faborMatches = [];
    let apiFootballLoaded = false;

    // تحميل المباريات من API-Football وFabor
    const results = await Promise.allSettled([
      fetch(`${MATCHES_API_URL}fixtures?date=${targetDate}`),
      fetch(`${API_URL}?day=${day}`)
    ]);

    // المصدر الأساسي: API-Football
    try {
      if (results[0].status !== 'fulfilled' || !results[0].value.ok) {
        throw new Error('تعذر الاتصال بمصدر API-Football');
      }

      const data = await results[0].value.json();
      const fixtures = data?.data?.response;

      if (!data.success || !Array.isArray(fixtures)) {
        throw new Error('بيانات API-Football غير صالحة');
      }

      apiFootballLoaded = true;

      const allowedLeagueIds = new Set([
        1, 2, 3, 5, 6, 8, 9, 12, 17, 18, 24, 36, 39, 61, 78, 88,
        89, 95, 99, 100, 101, 135, 140, 141,
        186, 187, 201, 236, 324, 334, 336,
        399, 411, 403, 435, 436, 514, 570,
        66, 828, 887, 848
      ]);
      const seenIds = new Set();

      sportApiMatches = fixtures
        .filter(item => {
          const id = item.fixture?.id;
          if (!id || !allowedLeagueIds.has(Number(item.league?.id)) || seenIds.has(id) ||
            !item.teams?.home?.name ||
            !item.teams?.away?.name
          ) return false;

          seenIds.add(id);
          return true;
        })
        .map(item => {
          const fixture = item.fixture;
          const kickoffDate = new Date(fixture.date);
          const time = Number.isNaN(kickoffDate.getTime())
            ? '--:--'
            : `${String(kickoffDate.getHours()).padStart(2, '0')}:${String(kickoffDate.getMinutes()).padStart(2, '0')}`;

          const homeScore = item.goals?.home;
          const awayScore = item.goals?.away;

          return {
            home: item.teams.home.name,
            away: item.teams.away.name,
            homeTeamId: item.teams.home.id || null,
            awayTeamId: item.teams.away.id || null,
            homeLogo: item.teams.home.logo || (item.teams.home.id ? `https://charara-standings-api.hasnnoui73.workers.dev/teams/${item.teams.home.id}/logo` : ''),
            awayLogo: item.teams.away.logo || (item.teams.away.id ? `https://charara-standings-api.hasnnoui73.workers.dev/teams/${item.teams.away.id}/logo` : ''),
            league: item.league?.name || 'بطولة أخرى',
            leagueLogo: item.league?.logo || '',
            time,
            score: homeScore == null || awayScore == null
              ? null
              : [String(homeScore), String(awayScore)],
            status:
              translateFixtureStatus(fixture.status?.short) ||
              fixture.status?.long ||
              'موعد المباراة',
            url: `apifootball:${fixture.id}`,
            matchDate: targetDate,
            isApiSportsFixture: true,
            apiSportsFixtureId: fixture.id,
            apiSportsFixture: item,
            streamUrl: null
          };
        });

    } catch (error) {
      console.log('SportAPI fixtures error:', error.message);
    }

    // تحميل روابط Fabor
    try {
      if (results[1].status !== 'fulfilled' || !results[1].value.ok) {
        throw new Error('تعذر الاتصال بمصدر Fabor');
      }

      const data = await results[1].value.json();

      if (data.success && Array.isArray(data.matches)) {
        faborMatches = data.matches.map(match => ({
          ...match,
          matchDate:
            (typeof match.url === 'string'
              ? match.url.match(/\d{4}-\d{2}-\d{2}/)?.[0]
              : null) || targetDate
        }));
      }
    } catch (error) {
      console.log('Fabor fixtures error:', error.message);
    }

    // ربط البث فقط عند تطابق الفريقين والتوقيت
    const normalizeTeam = value =>
      String(value || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\u0600-\u06FF]/g, '');

    const getLocalMinutes = (date, time) => {
      if (!date || !/^\d{1,2}:\d{2}$/.test(String(time || ''))) return null;
      const parts = time.split(':').map(Number);
      const value = new Date(`${date}T00:00:00`);
      if (Number.isNaN(value.getTime())) return null;
      return value.getTime() / 60000 + parts[0] * 60 + parts[1];
    };

    for (const match of sportApiMatches) {
      const home = normalizeTeam(match.home);
      const away = normalizeTeam(match.away);
      const apiMinutes = getLocalMinutes(targetDate, match.time);

      if (!home || !away || apiMinutes == null) continue;

      const candidates = faborMatches.filter(fabor => {
        const sameTeams =
          home === normalizeTeam(fabor.home) &&
          away === normalizeTeam(fabor.away);

        const faborMinutes = getLocalMinutes(
          fabor.matchDate || targetDate,
          fabor.time
        );

        return sameTeams &&
          faborMinutes != null &&
          Math.abs(apiMinutes - faborMinutes) <= 15 &&
          typeof fabor.url === 'string' &&
          /^https?:\/\//i.test(fabor.url);
      });

      if (candidates.length === 1) {
        // تم تعطيل ربط بث Fabor إلى حين التحقق من الترخيص.
      }
    }

    // Fabor للروابط فقط؛ لا يعرض مباريات دون بيانات API-Football
      const updatedMatches = sportApiMatches;

    if (apiFootballLoaded) {
      setMatches(updatedMatches);

      setSelectedMatch(current => {
        if (!current) return current;
        const latestMatch = updatedMatches.find(
          match => match.url === current.url
        );
        return latestMatch ? { ...current, ...latestMatch } : current;
      });

      if (updatedMatches.length === 0) {
        setMatchesError('لا توجد مباريات متاحة حالياً من المصادر المتصلة.');
      }
    } else {
      setMatchesError('تعذر تحديث المباريات؛ نحتفظ بآخر بيانات متاحة.');
    }

  } catch (error) {
    console.log('Fetch matches error:', error.message);
    setMatchesError('تعذر تحميل المباريات. تحقق من الإنترنت وحاول مجدداً.');
  } finally {
    matchesRequestInProgressRef.current = false;
    setMatchesLoading(false);
  }
};

useEffect(() => {
    if (tab !== 'المباريات' && tab !== 'توقعات شرارة') return;

    // جلب المباريات فور فتح الصفحة
    fetchMatches(matchDay);

    // تحديث تلقائي كل 10 دقائق
    const timer = setInterval(() => {
      fetchMatches(matchDay);
    }, 10 * 60 * 1000);

    return () => clearInterval(timer);
  }, [tab, matchDay]);

  useEffect(() => {
    const finishedMatches = matches.filter(match => {
      const statusCode = String(
        match.apiSportsFixture?.fixture?.status?.short || ''
      ).toUpperCase();
      return ['FT', 'AET', 'PEN'].includes(statusCode) &&
        Array.isArray(match.score) &&
        match.score.length === 2 &&
        match.score.every(value => /^\d{1,2}$/.test(String(value)));
    });

    if (!finishedMatches.length || newsPublishInProgressRef.current) return;

    const signature = finishedMatches.map(match => [
      match.apiSportsFixtureId || match.url,
      match.apiSportsFixture?.fixture?.status?.short || '',
      (match.score || []).join('-')
    ].join('|')).join(';');

    if (!signature || newsPublishSignatureRef.current === signature) return;

    newsPublishInProgressRef.current = true;
    newsPublishSignatureRef.current = signature;

    fetch(`${SHARARA_AI_URL}/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        footballContext: {
          matches: finishedMatches.map(match => ({
            home: match.home,
            away: match.away,
            league: match.league,
            date: match.matchDate || '',
            score: match.score,
            statusCode: match.apiSportsFixture?.fixture?.status?.short || ''
          }))
        }
      })
    })
      .then(response => response.json())
      .then(data => {
        if (data.success && data.published > 0) {
          loadShararaNews(false);
        }
      })
      .catch(error => {
        newsPublishSignatureRef.current = '';
        console.log('Sharara auto-publish error:', error.message);
      })
      .finally(() => {
        newsPublishInProgressRef.current = false;
      });
  }, [matches]);

  const fetchMatchStats = async (match) => {
    if (!match?.url) return;

    const date = match.matchDate || match.url.match(/\d{4}-\d{2}-\d{2}/)?.[0];
    if (!date) return;

    const requestId = ++matchRequestIdRef.current;
    activeMatchUrlRef.current = match.url;
    currentFixtureIdRef.current = null;
    currentFixtureTeamsRef.current = { homeId: null, awayId: null };
    currentFixtureApiRef.current = '';
    const isCurrentRequest = () =>
      requestId === matchRequestIdRef.current && activeMatchUrlRef.current === match.url;

    setStatsLoading(true);
    setStatsError('');
    setMatchStats([]);
    setLineupsLoading(true);
    setLineupsError('');
    setMatchLineups([]);
    setMatchPlayerRatings([]);
    setPlayersLoading(true);
    let ratingsRequestStarted = false;

    try {
      const fixture = (match.isApiFootballFixture || match.isAfconFixture || match.isSportApiFixture)
        ? (match.apiFootballFixture || match.afconFixture || match.sportApiFixture)
        : await findMatchingFixture(match.home, match.away, date, match.time);

      if (!isCurrentRequest()) return;

      if (!fixture?.fixture?.id) {
        setStatsError('لم يتم العثور على مباراة مطابقة بشكل مؤكد.');
        setLineupsError('تعذر العثور على المباراة لجلب التشكيلة.');
        setPlayersLoading(false);
        return;
      }

      currentFixtureApiRef.current = match.isApiFootballFixture ? STATS_API_URL : (match.isAfconFixture || match.isSportApiFixture) ? AFCON_API_URL : STATS_API_URL;
      currentFixtureIdRef.current = fixture.fixture.id;
      currentFixtureTeamsRef.current = {
        homeId: fixture.teams?.home?.id,
        awayId: fixture.teams?.away?.id
      };
      setFixtureStatus(fixture.fixture.status?.short || '');

      // جلب تقييمات اللاعبين بشكل مستقل عن بقية بيانات المباراة
      ratingsRequestStarted = true;
      (async () => {
        try {
          const playersResponse = await fetch(
            `${currentFixtureApiRef.current}fixtures/players?fixture=${fixture.fixture.id}`
          );
          if (!isCurrentRequest()) return;

          if (!playersResponse.ok) {
            throw new Error('تعذر تحميل تقييمات اللاعبين');
          }

          const playersData = await playersResponse.json();
          if (!isCurrentRequest()) return;
          const teams = playersData.data?.response || [];

          const ratedPlayers = teams.flatMap(team =>
            (team.players || []).map(item => {
              const statistics = item.statistics?.[0] || {};
              const rawRating = statistics.games?.rating;

              return {
                ...item,
                teamName: team.team?.name || '',
                playerRating: rawRating == null || rawRating === ''
                  ? null
                  : Number(rawRating),
                minutesPlayed: Number(statistics.games?.minutes || 0),
                playerStats: {
                  goals: statistics.goals?.total ?? 0,
                  assists: statistics.goals?.assists ?? 0,
                  shots: statistics.shots?.total ?? 0,
                  shotsOnTarget: statistics.shots?.on ?? 0,
                  passes: statistics.passes?.total ?? 0,
                  passAccuracy: statistics.passes?.accuracy ?? null,
                  tackles: statistics.tackles?.total ?? 0,
                  yellowCards: statistics.cards?.yellow ?? 0,
                  redCards: statistics.cards?.red ?? 0,
                },
              };
            })
          ).filter(player =>
            Number.isFinite(player.playerRating) &&
            player.playerRating !== null &&
            player.minutesPlayed > 0
          ).sort((a, b) =>
          (b.playerRating - a.playerRating) ||
          (b.playerStats.goals - a.playerStats.goals) ||
          (b.playerStats.assists - a.playerStats.assists) ||
          (b.minutesPlayed - a.minutesPlayed)
        );

          if (isCurrentRequest()) setMatchPlayerRatings(ratedPlayers);
        } catch (playersError) {
          console.log('Player ratings:', playersError.message);
          if (isCurrentRequest()) setMatchPlayerRatings([]);
        } finally {
          if (isCurrentRequest()) setPlayersLoading(false);
        }
      })();

      try {
        const lineupsResponse = await fetch(
          `${currentFixtureApiRef.current}fixtures/lineups?fixture=${fixture.fixture.id}`
        );
        if (!isCurrentRequest()) return;

        if (!lineupsResponse.ok) {
          throw new Error('تعذر تحميل التشكيلة');
        }

        const lineupsData = await lineupsResponse.json();
        if (!isCurrentRequest()) return;
        const incomingLineups = lineupsData.data?.response || [];
        setMatchLineups(incomingLineups);

        if (incomingLineups.length === 0) {
          setLineupsError('لم تُعلن التشكيلة الرسمية بعد.');
        }
      } catch (lineupError) {
        if (!isCurrentRequest()) return;
        setMatchLineups([]);
        setLineupsError('التشكيلة غير متاحة حاليًا.');
      }

      const eventsResponse = await fetch(
        `${currentFixtureApiRef.current}fixtures/events?fixture=${fixture.fixture.id}`
      );
      if (!isCurrentRequest()) return;
      if (eventsResponse.ok) {
        const eventsData = await eventsResponse.json();
        if (!isCurrentRequest()) return;
        const incomingEvents = eventsData.data?.response || [];
        const fixtureId = String(fixture.fixture.id);
        const eventKey = event => [
          event.time?.elapsed, event.time?.extra, event.team?.id,
          event.type, event.detail, event.player?.id
        ].join('|');
        const previousKeys = previousEventsRef.current[fixtureId];

        if (previousKeys) {
          incomingEvents.forEach(event => {
            if (previousKeys.has(eventKey(event))) return;
            const type = String(event.type || '');
            const detail = String(event.detail || '');
            if (/goal/i.test(type)) {
              speakMatchAlert('هدف! تم تسجيل هدف');
            } else if (/card/i.test(type) && /red/i.test(detail)) {
              speakMatchAlert('بطاقة حمراء!');
            }
          });
        }

        previousEventsRef.current[fixtureId] = new Set(incomingEvents.map(eventKey));
        setMatchEvents(incomingEvents);
      } else {
        setMatchEvents([]);
      }

      const response = await fetch(
        `${currentFixtureApiRef.current}fixtures/statistics?fixture=${fixture.fixture.id}`
      );
      if (!isCurrentRequest()) return;
      if (!response.ok) throw new Error('تعذر تحميل الإحصائيات');

      const data = await response.json();
      if (!isCurrentRequest()) return;
      const statistics = data.data?.response || [];

      const homeId = currentFixtureTeamsRef.current.homeId;
      const awayId = currentFixtureTeamsRef.current.awayId;
      const homeStats = statistics.find(team => String(team.team?.id) === String(homeId));
      const awayStats = statistics.find(team => String(team.team?.id) === String(awayId));

      if (!homeStats || !awayStats) {
        setStatsError('الإحصائيات ستظهر عند انطلاق المباراة.');
        return;
      }

      setMatchStats([homeStats, awayStats]);
    } catch (error) {
      if (!isCurrentRequest()) return;
      setStatsError('تعذر تحميل إحصائيات المباراة حاليًا.');
      if (!ratingsRequestStarted) setPlayersLoading(false);
    } finally {
      if (isCurrentRequest()) {
        setStatsLoading(false);
        setLineupsLoading(false);
      }
    }
  };

  useEffect(() => {
    if (selectedMatch) fetchMatchStats(selectedMatch);
    else {
      ++matchRequestIdRef.current;
      activeMatchUrlRef.current = null;
      setMatchStats([]);
      setMatchEvents([]);
      setMatchLineups([]);
      setMatchPlayerRatings([]);
      setPlayersLoading(false);
      setLineupsLoading(false);
      setLineupsError('');
      setStatsError('');
      setFixtureStatus('');
    }
  }, [selectedMatch?.url]);

  useEffect(() => {
    if (!selectedMatch) {
      currentFixtureIdRef.current = null;
      currentFixtureTeamsRef.current = { homeId: null, awayId: null };
      currentFixtureApiRef.current = '';
      return;
    }

    let statsUpdateCounter = 0;

    const timer = setInterval(async () => {
      if (liveUpdateInProgressRef.current) return;
      const fixtureId = currentFixtureIdRef.current;
      if (!fixtureId) return;

      const liveMatchUrl = selectedMatch.url;
      const liveRequestId = matchRequestIdRef.current;
      const liveApiUrl = currentFixtureApiRef.current || STATS_API_URL;
      const liveTeams = { ...currentFixtureTeamsRef.current };

      const isCurrentLiveUpdate = () =>
        liveRequestId === matchRequestIdRef.current &&
        activeMatchUrlRef.current === liveMatchUrl &&
        String(currentFixtureIdRef.current) === String(fixtureId);

      liveUpdateInProgressRef.current = true;

      try {
        try {
          const statusResponse = await fetch(
            `${liveApiUrl}fixtures?id=${fixtureId}`
          );
          if (!isCurrentLiveUpdate()) return;

          if (statusResponse.ok) {
            const statusData = await statusResponse.json();
            if (!isCurrentLiveUpdate()) return;
            const latestFixture = statusData.data?.response?.[0];
            const latestStatus = latestFixture?.fixture?.status?.short;
            const homeGoals = latestFixture?.goals?.home;
            const awayGoals = latestFixture?.goals?.away;

            if (latestStatus) {
              setFixtureStatus(latestStatus);
            }

            if (Number.isFinite(homeGoals) && Number.isFinite(awayGoals)) {
              setSelectedMatch(current => {
                if (!current) return current;
                return { ...current, score: [homeGoals, awayGoals] };
              });
            }
          }
        } catch (statusError) {
          // لا نوقف تحديث الأحداث إذا تعذر جلب الحالة
        }

        const response = await fetch(
          `${liveApiUrl}fixtures/events?fixture=${fixtureId}`
        );
        if (!isCurrentLiveUpdate() || !response.ok) return;

        const data = await response.json();
        if (!isCurrentLiveUpdate()) return;
        const incomingEvents = data.data?.response || [];
        const id = String(fixtureId);
        const eventKey = event => [
          event.time?.elapsed, event.time?.extra, event.team?.id,
          event.type, event.detail, event.player?.id
        ].join('|');
        const previousKeys = previousEventsRef.current[id] || new Set();

        incomingEvents.forEach(event => {
          if (previousKeys.has(eventKey(event))) return;
          const type = String(event.type || '');
          const detail = String(event.detail || '');
          if (!isCurrentLiveUpdate()) return;
          if (/goal/i.test(type)) {
            speakMatchAlert('هدف! تم تسجيل هدف');
          } else if (/card/i.test(type) && /red/i.test(detail)) {
            speakMatchAlert('بطاقة حمراء!');
          }
        });

        previousEventsRef.current[id] = new Set(incomingEvents.map(eventKey));
        setMatchEvents(incomingEvents);

        if (++statsUpdateCounter % 3 === 0) {
          const statsResponse = await fetch(
            `${liveApiUrl}fixtures/statistics?fixture=${fixtureId}`
          );
          if (!isCurrentLiveUpdate()) return;

          if (statsResponse.ok) {
            const statsData = await statsResponse.json();
            if (!isCurrentLiveUpdate()) return;
            const statistics = statsData.data?.response || [];
            const homeId = liveTeams.homeId;
            const awayId = liveTeams.awayId;
            const homeStats = statistics.find(team => String(team.team?.id) === String(homeId));
            const awayStats = statistics.find(team => String(team.team?.id) === String(awayId));

            if (homeStats && awayStats) {
              setMatchStats([homeStats, awayStats]);
              setStatsError('');
            }
          }
        }
      } catch (error) {
        // تجاهل أخطاء التحديث المؤقتة
      } finally {
        liveUpdateInProgressRef.current = false;
      }
    }, 60000);

    return () => clearInterval(timer);
  }, [selectedMatch?.url, soundEnabled]);

  const playStream = () => {
    const url = streamUrl.trim();

    if (!/^https?:\/\//i.test(url)) {
      Alert.alert('رابط غير صالح', 'أدخل رابطاً يبدأ بـ https:// أو http://');
      return;
    }

    try {
      const isHls = /\.m3u8(?:$|[?#])/i.test(url);
      player.replace({
        uri: url,
        ...(isHls ? { contentType: 'hls' } : {}),
      });
      player.play();
    } catch (error) {
      Alert.alert('تعذر التشغيل', 'تحقق من الرابط وحاول مرة أخرى.');
    }
  };

  const openMatchInsideApp = (url) => {
    if (!url || !/^https?:\/\//i.test(url)) {
      Alert.alert('تنبيه', 'رابط المباراة غير صالح.');
      return;
    }
    setInternalMatchUrl(url);
  };

  const openPlatform = async (url) => {
    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert(
        'تعذر فتح الرابط',
        'تحقق من اتصال الإنترنت وحاول مرة أخرى.'
      );
    }
  };

  const Header = () => (
    <View style={styles.header}>
      <View>
        <Text style={styles.brand}>
          CHARARA <Text style={{ color: GREEN }}>SPORT</Text>
        </Text>
        <Text style={styles.subtitle}>منصة الرياضة العالمية</Text>
      </View>
      <View style={styles.logo}>
        <Text style={styles.logoText}>⚽</Text>
      </View>
    </View>
  );

  const BroadcastPage = () => (
    <>
      <View style={styles.broadcastHero}>
        <Text style={styles.broadcastHeroIcon}>📺</Text>
        <Text style={styles.broadcastHeroTitle}>
          البث الرياضي الرسمي
        </Text>
        <Text style={styles.broadcastHeroDesc}>
          اكتشف المنصات الرياضية الرسمية لمتابعة المباريات
          والبرامج عبر الإنترنت.
        </Text>
        <View style={styles.officialBadge}>
          <Text style={styles.officialBadgeText}>
            ✓ مصادر رسمية
          </Text>
        </View>
      </View>

      <SectionTitle title="منصات المشاهدة الرسمية" />

      {platforms.map((platform) => (
        <View key={platform.name} style={styles.platformCard}>
          <View style={styles.platformTop}>
            <Text style={styles.platformIcon}>{platform.icon}</Text>
            <View style={styles.platformInfo}>
              <Text style={styles.platformName}>
                {platform.name}
              </Text>
              <Text style={styles.platformDescription}>
                {platform.description}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.watchButton}
            onPress={() => openPlatform(platform.url)}
            activeOpacity={0.8}
          >
            <Text style={styles.watchButtonText}>
              افتح المنصة الرسمية ←
            </Text>
          </TouchableOpacity>
        </View>
      ))}


            <SectionTitle title="قنوات ومنصات رياضية عالمية" />
            <Text style={styles.channelIntro}>
              روابط الناشرين الرسميين. قد يتطلب بعض المحتوى اشتراكاً أو يكون محدوداً جغرافياً.
            </Text>
            {officialSportsChannels.map((channel) => (
              <View key={channel.name} style={styles.channelCard}>
                <View style={styles.channelInfo}>
                  <Text style={styles.channelIcon}>{channel.icon}</Text>
                  <View style={styles.channelText}>
                    <Text style={styles.channelName}>{channel.name}</Text>
                    <Text style={styles.channelSubtitle}>
                      {channel.country} · {channel.subtitle}
                    </Text>
                    <Text style={styles.channelStatus}>{channel.availability}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.channelButton}
                  onPress={() => openPlatform(channel.url)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.channelButtonText}>افتح المصدر الرسمي ←</Text>
                </TouchableOpacity>
              </View>
            ))}

            <SectionTitle title="القنوات الجزائرية الرسمية" />

      <View style={styles.channelIntro}>
        <Text style={styles.channelIntroTitle}>🇩🇿 التلفزيون الجزائري EPTV</Text>
        <Text style={styles.channelIntroText}>
          اختر القناة لفتح صفحتها الرسمية. البث المباشر داخل التطبيق
          سيُفعّل عند توفر رابط بث رسمي قابل للتشغيل.
        </Text>
      </View>
      <View style={styles.playerCard}>
        <View style={styles.playerScreen}>
          <VideoView
            ref={videoViewRef}
            style={styles.videoView}
            player={player}
            nativeControls={false}
            allowsFullscreen
            allowsPictureInPicture={false}
          />
        </View>

        <TextInput
          value={streamUrl}
          onChangeText={setStreamUrl}
          placeholder="ألصق رابط البث هنا (.m3u8 أو MP4)"
          placeholderTextColor={MUTED}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          style={{
            backgroundColor: '#020403',
            color: '#FFFFFF',
            borderColor: '#205735',
            borderWidth: 1,
            borderRadius: 10,
            padding: 12,
            marginTop: 12,
            textAlign: 'left',
          }}
        />

        <TouchableOpacity
          style={[styles.playerButton, { marginTop: 10 }]}
          onPress={playStream}
          activeOpacity={0.8}
        >
          <Text style={styles.playerButtonText}>▶ تحميل وتشغيل الرابط</Text>
        </TouchableOpacity>

        <View style={styles.playerControls}>
          <TouchableOpacity
            style={styles.playerButton}
            onPress={playStream}
          >
            <Text style={styles.playerButtonText}>▶ تشغيل</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.playerButton}
            onPress={() => videoViewRef.current?.enterFullscreen()}
          >
            <Text style={styles.playerButtonText}>⛶ ملء الشاشة</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.playerFootnote}>
          يدعم روابط الفيديو المباشرة مثل HLS عند توفر مصدر مرخّص.
        </Text>
      </View>

      <View style={{
        backgroundColor: '#101D16',
        borderRadius: 20,
        padding: 18,
        marginTop: 8,
        marginBottom: 14,
        borderWidth: 1,
        borderColor: '#28613C',
      }}>
        <Text style={{ color: GREEN, fontSize: 12, fontWeight: '900', textAlign: 'right' }}>
          CHARARA SPORT DZ · ARABIC SPORTS
        </Text>
        <Text style={{ color: '#FFFFFF', fontSize: 23, fontWeight: '900', textAlign: 'right', marginTop: 9 }}>
          📺 القنوات الرياضية العربية
        </Text>
        <Text style={{ color: '#B5C8BA', fontSize: 13, lineHeight: 22, textAlign: 'right', marginTop: 8 }}>
          اكتشف قنوات beIN SPORTS وبرامجها ومواعيد المباريات عبر دليلها الرسمي.
        </Text>
        <View style={{
          alignSelf: 'flex-end',
          backgroundColor: '#173D28',
          borderRadius: 20,
          paddingHorizontal: 12,
          paddingVertical: 7,
          marginTop: 12,
        }}>
          <Text style={{ color: '#8BE6A9', fontSize: 11, fontWeight: '900' }}>
            ✓ دليل القنوات الرسمي
          </Text>
        </View>
        <Text style={{ color: '#E8C77A', fontSize: 11, textAlign: 'right', marginTop: 12, lineHeight: 19 }}>
          المشاهدة المباشرة داخل التطبيق ستتوفر بعد تأمين حقوق البث واتفاقية التوزيع في الجزائر.
        </Text>
        <TouchableOpacity
          style={{
            backgroundColor: GREEN,
            padding: 13,
            borderRadius: 12,
            alignItems: 'center',
            marginTop: 14,
          }}
          onPress={() => openPlatform('https://www.beinsports.com/en-mena/tv-guide')}
          activeOpacity={0.8}
        >
          <Text style={{ color: '#06130A', fontSize: 13, fontWeight: '900' }}>
            افتح دليل beIN الرسمي ←
          </Text>
        </TouchableOpacity>
      </View>

      {[
        { title: 'القنوات الرئيسية', group: 'القنوات الرئيسية', icon: '⚽' },
        { title: 'قنوات XTRA', group: 'قنوات XTRA', icon: '➕' },
        { title: 'قنوات MAX', group: 'قنوات MAX', icon: '🏆' },
        { title: 'قنوات AFC', group: 'قنوات AFC', icon: '🌏' },
        { title: 'القنوات المتخصصة', group: 'قنوات متخصصة', icon: '📺' },
      ].map((section) => {
        const groupChannels = beinChannels.filter(
          channel => channel.group === section.group
        );

        if (groupChannels.length === 0) return null;

        return (
          <View key={section.group}>
            <SectionTitle title={section.icon + ' ' + section.title + ' (' + groupChannels.length + ')'} />
            {groupChannels.map((channel) => (
              <View key={channel.name} style={styles.channelCard}>
                <View style={styles.channelInfo}>
                  <Text style={styles.channelIcon}>{channel.icon}</Text>
                  <View style={styles.channelText}>
                    <Text style={styles.channelName}>{channel.name}</Text>
                    <Text style={styles.channelSubtitle}>{channel.subtitle}</Text>
                    <Text style={styles.channelStatus}>دليل beIN الرسمي</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.channelButton}
                  onPress={() => openPlatform('https://www.beinsports.com/en-mena/tv-guide')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.channelButtonText}>فتح دليل القنوات ←</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        );
      })}

      <View style={{ backgroundColor: PANEL, padding: 14, borderRadius: 14, marginBottom: 12, borderWidth: 1, borderColor: '#205735' }}>
        <Text style={{ color: GREEN, fontSize: 16, fontWeight: '900', textAlign: 'right', marginBottom: 10 }}>
          🌍 اختر بلد القنوات
        </Text>
        <TouchableOpacity
          onPress={() => setSelectedBroadcastCountry('الجزائر')}
          activeOpacity={0.8}
          style={{
            backgroundColor: selectedBroadcastCountry === 'الجزائر' ? '#087A48' : '#14251D',
            padding: 12,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: GREEN,
            alignItems: 'center'
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>🇩🇿 الجزائر</Text>
        </TouchableOpacity>
        <Text style={{ color: MUTED, fontSize: 11, textAlign: 'right', marginTop: 9 }}>
          ستضاف دول أخرى بعد التحقق من قنواتها ومصادر البث الرسمية.
        </Text>
      </View>

      {selectedBroadcastCountry === 'الجزائر' && algerianChannels.map((channel) => (
        <View key={channel.name} style={styles.channelCard}>
          <View style={styles.channelInfo}>
            <Text style={styles.channelIcon}>{channel.icon}</Text>
            <View style={styles.channelText}>
              <Text style={styles.channelName}>{channel.name}</Text>
              <Text style={styles.channelSubtitle}>{channel.subtitle}</Text>
              <Text style={styles.channelStatus}>صفحة رسمية للقناة</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.channelButton}
            onPress={() => openPlatform(channel.url)}
            activeOpacity={0.8}
          >
            <Text style={styles.channelButtonText}>فتح صفحة القناة ←</Text>
          </TouchableOpacity>
        </View>
      ))}

      <View style={styles.noticeCard}>
        <Text style={styles.noticeTitle}>
          ⚠️ ملاحظة حول حقوق البث
        </Text>
        <Text style={styles.noticeText}>
          لا تتوفر جميع المباريات على كل المنصات.
          يختلف البث حسب البلد والبطولة وحقوق النقل.
          قد تحتاج بعض الخدمات إلى اشتراك.
        </Text>
      </View>

      <View style={styles.emptyCard}>
        <Text style={styles.emptyIcon}>⚽</Text>
        <Text style={styles.emptyTitle}>
          روابط مشاهدة المباريات
        </Text>
        <Text style={styles.emptyDesc}>
          سنضيف روابط المشاهدة الرسمية الخاصة بكل مباراة
          بعد ربط التطبيق بمصدر بيانات رياضي والتحقق
          من حقوق البث وتوفر الروابط.
        </Text>
      </View>
    </>
  );

  const getMatchStatusCode = match =>
    String(match.apiSportsFixture?.fixture?.status?.short || '').toUpperCase();

  const isLiveMatch = match =>
    ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'SUSP', 'INT', 'LIVE']
      .includes(getMatchStatusCode(match));

  const isUpcomingMatch = match =>
    ['NS', 'TBD'].includes(getMatchStatusCode(match));

  const isFinishedMatch = match =>
    ['FT', 'AET', 'PEN', 'AWD', 'WO'].includes(getMatchStatusCode(match));

  const MatchesPage = () => (
    <>
      <View style={{
        backgroundColor: '#0D1D13',
        borderRadius: 22,
        padding: 18,
        marginBottom: 18,
        borderWidth: 1,
        borderColor: '#28613C',
        overflow: 'hidden',
      }}>
        <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#8BCFA4', fontSize: 11, fontWeight: '800', textAlign: 'right', letterSpacing: 1 }}>
              CHARARA SPORT DZ
            </Text>
            <Text style={{ color: '#FFFFFF', fontSize: 25, fontWeight: '900', textAlign: 'right', marginTop: 5 }}>
              المباريات
            </Text>
            <Text style={{ color: '#A5B9AA', fontSize: 11, textAlign: 'right', marginTop: 5 }}>
              تابع النتائج والمواعيد لحظة بلحظة
            </Text>
          </View>
          <View style={{
            width: 58,
            height: 58,
            borderRadius: 29,
            backgroundColor: '#153D27',
            borderWidth: 1,
            borderColor: '#34794C',
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: 12,
          }}>
            <Text style={{ fontSize: 29 }}>⚽</Text>
          </View>
        </View>
        <View style={{
          marginTop: 16,
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: '#244532',
          flexDirection: 'row-reverse',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <Text style={{ color: '#A5B9AA', fontSize: 11 }}>
            اختر اليوم لمتابعة المباريات
          </Text>
          <Text style={{ color: GREEN, fontSize: 11, fontWeight: '900' }}>
            ● تغطية المباريات
          </Text>
        </View>
      </View>

      <View style={{
        flexDirection: 'row-reverse',
        gap: 9,
        marginBottom: 18,
      }}>
        {[
          { label: 'الأمس', value: 'yesterday', icon: '◀' },
          { label: 'اليوم', value: 'today', icon: '●' },
          { label: 'الغد', value: 'tomorrow', icon: '▶' },
        ].map(item => (
          <TouchableOpacity
            key={item.value}
            onPress={() => setMatchDay(item.value)}
            style={{
              flex: 1,
              paddingVertical: 13,
              borderRadius: 15,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: matchDay === item.value ? '#00E676' : '#111F16',
              borderWidth: 1,
              borderColor: matchDay === item.value ? '#00E676' : '#31543B',
              elevation: matchDay === item.value ? 4 : 0,
            }}
          >
            <Text style={{
              color: matchDay === item.value ? '#07140B' : '#91A398',
              fontSize: 10,
              marginBottom: 5,
              fontWeight: '800',
            }}>
              {item.icon}
            </Text>
            <Text style={{
              color: matchDay === item.value ? '#07140B' : '#FFFFFF',
              fontWeight: '900',
              fontSize: 13,
            }}>
              {item.label}
            </Text>
            {matchDay === item.value && (
              <View style={{
                width: 17,
                height: 3,
                borderRadius: 3,
                backgroundColor: '#07552C',
                marginTop: 6,
              }} />
            )}
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ marginBottom: 17 }}>
        <View style={{
          flexDirection: 'row-reverse',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 11,
        }}>
          <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>
            🏆 البطولات
          </Text>
          <Text style={{ color: MUTED, fontSize: 10 }}>
            تصفية المباريات
          </Text>
        </View>
        <View style={{
          flexDirection: 'row-reverse',
          flexWrap: 'wrap',
          gap: 8,
        }}>
          {['الكل', ...new Set(matches.map(match => match.league || 'غير محدد'))].map(league => (
            <TouchableOpacity
              key={league}
              onPress={() => setSelectedLeagueFilter(league)}
              style={{
                backgroundColor: selectedLeagueFilter === league ? '#00E676' : '#111F16',
                borderColor: selectedLeagueFilter === league ? '#00E676' : '#31543B',
                borderWidth: 1,
                borderRadius: 13,
                paddingVertical: 10,
                paddingHorizontal: 15,
              }}
            >
              <Text style={{
                color: selectedLeagueFilter === league ? '#07140B' : '#DCE9DF',
                fontWeight: '900',
                fontSize: 11,
              }}>
                {league}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={{ marginBottom: 17 }}>
        <Text style={{
          color: '#FFFFFF',
          fontSize: 14,
          fontWeight: '900',
          textAlign: 'right',
          marginBottom: 11,
        }}>
          📊 تصنيف المباريات
        </Text>
        <View style={{
          flexDirection: 'row-reverse',
          flexWrap: 'wrap',
          gap: 8,
        }}>
          {[
            { key: 'live', label: '🔴 المباشرة', test: isLiveMatch },
            { key: 'upcoming', label: '🕒 القادمة', test: isUpcomingMatch },
            { key: 'finished', label: '🏁 المنتهية', test: isFinishedMatch },
            { key: 'all', label: '🌍 جميع المباريات', test: () => true },
          ].map(item => {
            const leagueMatches = matches.filter(match =>
              selectedLeagueFilter === 'الكل' ||
              (match.league || 'غير محدد') === selectedLeagueFilter
            );
            const count = leagueMatches.filter(item.test).length;
            const active = selectedMatchStatusFilter === item.key;

            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => setSelectedMatchStatusFilter(item.key)}
                style={{
                  backgroundColor: active ? '#00E676' : '#111F16',
                  borderColor: active ? '#00E676' : '#31543B',
                  borderWidth: 1,
                  borderRadius: 13,
                  paddingVertical: 10,
                  paddingHorizontal: 13,
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  gap: 7,
                }}
              >
                <Text style={{
                  color: active ? '#07140B' : '#DCE9DF',
                  fontWeight: '900',
                  fontSize: 11,
                }}>
                  {item.label}
                </Text>
                <Text style={{
                  color: active ? '#07140B' : '#00E676',
                  fontWeight: '900',
                  fontSize: 11,
                }}>
                  {count}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <TouchableOpacity
        onPress={() => fetchMatches(matchDay)}
        disabled={matchesLoading}
        activeOpacity={0.8}
        style={{
          backgroundColor: '#123D25',
          borderColor: '#267A43',
          borderWidth: 1,
          paddingVertical: 13,
          paddingHorizontal: 16,
          borderRadius: 15,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
          flexDirection: 'row',
          gap: 9,
          opacity: matchesLoading ? 0.65 : 1,
        }}
      >
        <Text style={{ color: GREEN, fontSize: 17, fontWeight: '900' }}>
          {matchesLoading ? '◌' : '↻'}
        </Text>
        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>
          {matchesLoading ? 'جارٍ تحديث المباريات...' : 'تحديث المباريات'}
        </Text>
      </TouchableOpacity>

      {matchesLoading ? (
        <View style={styles.emptyCard}>
          <Text style={{ color: GREEN, fontSize: 16, fontWeight: '800' }}>جارٍ تحميل المباريات...</Text>
        </View>
      ) : matchesError ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>⚠️</Text>
          <Text style={styles.emptyDesc}>{matchesError}</Text>
          <TouchableOpacity onPress={() => fetchMatches(matchDay)} style={styles.heroButton}>
            <Text style={styles.heroButtonText}>إعادة المحاولة</Text>
          </TouchableOpacity>
        </View>
      ) : matches.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>⚽</Text>
          <Text style={styles.emptyTitle}>لا توجد مباريات متاحة</Text>
        </View>
      ) : matches.filter(match =>
        (selectedLeagueFilter === 'الكل' ||
          (match.league || 'غير محدد') === selectedLeagueFilter) &&
        (selectedMatchStatusFilter === 'all' ||
          (selectedMatchStatusFilter === 'live' && isLiveMatch(match)) ||
          (selectedMatchStatusFilter === 'upcoming' && isUpcomingMatch(match)) ||
          (selectedMatchStatusFilter === 'finished' && isFinishedMatch(match)))
      ).length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>⚽</Text>
          <Text style={styles.emptyTitle}>لا توجد مباريات ضمن هذا التصنيف</Text>
        </View>
      ) : (
        matches.filter(match =>
          (selectedLeagueFilter === 'الكل' ||
            (match.league || 'غير محدد') === selectedLeagueFilter) &&
          (selectedMatchStatusFilter === 'all' ||
            (selectedMatchStatusFilter === 'live' && isLiveMatch(match)) ||
            (selectedMatchStatusFilter === 'upcoming' && isUpcomingMatch(match)) ||
            (selectedMatchStatusFilter === 'finished' && isFinishedMatch(match)))
        ).sort((a, b) => {
          const rank = match =>
            isLiveMatch(match) ? 0 :
            isUpcomingMatch(match) ? 1 :
            isFinishedMatch(match) ? 2 : 3;
          return rank(a) - rank(b);
        }).map((match, index) => (
          <View
            key={`${match.url}-${index}`}
            style={{
              backgroundColor: '#101E15',
              borderRadius: 23,
              padding: 18,
              marginBottom: 16,
              borderWidth: (favoriteTeams.includes(match.home) || favoriteTeams.includes(match.away)) ? 2 : 1,
              borderColor: (favoriteTeams.includes(match.home) || favoriteTeams.includes(match.away)) ? '#FFD700' : (isLiveMatch(match) ? '#FF4757' : '#28543A'),
              shadowColor: GREEN,
              shadowOpacity: 0.12,
              shadowRadius: 8,
              elevation: 3,
            }}
          >
            <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', flex: 1 }}>
                <TeamLogo uri={match.leagueLogo} size={22} style={{ marginLeft: 7 }} />
                <Text numberOfLines={1} style={{ color: '#DCECE0', fontSize: 11, fontWeight: '800', flex: 1, textAlign: 'right' }}>
                  {match.league || 'بطولة أخرى'}
                </Text>
              </View>
              {isLiveMatch(match) ? (
                <View style={{ backgroundColor: '#3A1117', borderColor: '#FF4757', borderWidth: 1, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 6, marginRight: 8, flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#FF4757', marginRight: 6 }} />
                  <Text style={{ color: '#FF6875', fontSize: 11, fontWeight: '900' }}>
                    {getMatchStatusCode(match) === 'HT'
                      ? 'استراحة'
                      : getMatchStatusCode(match) === 'SUSP' || getMatchStatusCode(match) === 'INT'
                        ? 'متوقفة'
                        : match.apiSportsFixture?.fixture?.status?.elapsed != null
                          ? `مباشر · ${match.apiSportsFixture.fixture.status.elapsed}′`
                          : 'مباشر الآن'}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={{ color: '#A9BCAF', textAlign: 'center', fontSize: 11, marginBottom: 13, fontWeight: '700' }}>
              {match.status || 'موعد المباراة'}  •  {match.time || '--:--'}
            </Text>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <TeamLogo uri={match.homeLogo} size={42} style={{ marginHorizontal: 6 }} />
                <Text style={{ color: '#FFFFFF', textAlign: 'center', fontWeight: '900', fontSize: 13 }}>{match.home}</Text>
                <TouchableOpacity onPress={() => toggleFavoriteTeam(match.home)} style={{ padding: 5 }}>
                  <Text style={{ color: favoriteTeams.includes(match.home) ? '#FFD700' : MUTED, fontSize: 19 }}>★</Text>
                </TouchableOpacity>
              </View>
              <View style={{ backgroundColor: '#07100A', paddingHorizontal: 19, paddingVertical: 14, borderRadius: 16, borderWidth: 1.5, borderColor: GREEN, minWidth: 84, alignItems: 'center' }}>
                <Text style={{ color: isLiveMatch(match) ? '#FF6875' : GREEN, fontSize: 23, fontWeight: '900', writingDirection: 'ltr' }}>
                  {Array.isArray(match.score) && match.score.length >= 2
                    ? `${match.score[0]} - ${match.score[1]}`
                    : 'VS'}
                </Text>
              </View>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <TeamLogo uri={match.awayLogo} size={42} style={{ marginHorizontal: 6 }} />
                <Text style={{ color: '#FFFFFF', textAlign: 'center', fontWeight: '900', fontSize: 13 }}>{match.away}</Text>
                <TouchableOpacity onPress={() => toggleFavoriteTeam(match.away)} style={{ padding: 5 }}>
                  <Text style={{ color: favoriteTeams.includes(match.away) ? '#FFD700' : MUTED, fontSize: 19 }}>★</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setSelectedMatch(match)}
              style={{ backgroundColor: '#1C3826', borderRadius: 13, padding: 13, alignItems: 'center', marginTop: 16, borderWidth: 1, borderColor: '#315D3E' }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 12 }}>
                تفاصيل المباراة
              </Text>
            </TouchableOpacity>

            {match.streamVerified === true &&
            typeof match.streamUrl === 'string' &&
            /^https?:\/\//i.test(match.streamUrl) ? (
              <TouchableOpacity
                onPress={() => openMatchInsideApp(match.streamUrl)}
                style={{ backgroundColor: '#00E676', borderRadius: 13, padding: 13, alignItems: 'center', marginTop: 10 }}
              >
                <Text style={{ color: '#07140B', fontWeight: '900', fontSize: 13 }}>
                  ▶ مشاهدة البث الرسمي
                </Text>
              </TouchableOpacity>
            ) : (
              <Text style={{ color: MUTED, fontSize: 11, textAlign: 'center', marginTop: 12 }}>
                لا يتوفر بث رسمي حالياً
              </Text>
            )}
          </View>
        ))
      )}

      <Text style={{ color: MUTED, fontSize: 10, textAlign: 'center', marginTop: 8, marginBottom: 15 }}>
        بيانات المباريات والنتائج من API-Football. روابط البث الرسمية ستتوفر عند اعتماد مصادر مرخصة.
      </Text>
    </>
  );

  const sendShararaAIMessage = async () => {
    const question = shararaAIMessage.trim();
    if (!question || shararaAILoading) return;

    const conversation = [
      ...shararaAIMessages,
      { role: 'user', text: question },
    ];

    setShararaAIMessages(conversation);
    setShararaAIMessage('');
    setShararaAILoading(true);

    try {
      const response = await fetch(
        'https://sharara-ai-brain.hasnnoui73.workers.dev',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: conversation.map(item => ({
              role: item.role,
              content: item.text,
            })),
            footballContext: {
              date: matches[0]?.matchDate || new Date().toISOString().slice(0, 10),
              matches: matches.slice(0, 40).map(match => ({
                home: match.home || '',
                away: match.away || '',
                league: match.league || '',
                date: match.matchDate || '',
                time: match.time || '',
                score: match.score || null,
                status: match.status || '',
                isApiSportsFixture: !!match.isApiSportsFixture,
              })),
              selectedMatch: selectedMatch ? {
                home: selectedMatch.home || '',
                away: selectedMatch.away || '',
                league: selectedMatch.league || '',
                date: selectedMatch.matchDate || '',
                time: selectedMatch.time || '',
                score: selectedMatch.score || null,
                status: fixtureStatus || selectedMatch.status || '',
                statistics: matchStats.slice(0, 2).map(team => ({
                  team: team.team?.name || '',
                  statistics: (team.statistics || []).slice(0, 40).map(stat => ({
                    type: String(stat.type || '').slice(0, 60),
                    value: stat.value ?? null,
                  })),
                })),
                events: matchEvents.slice(0, 80).map(event => ({
                  minute: event.time?.elapsed ?? null,
                  extraMinute: event.time?.extra ?? null,
                  team: event.team?.name || '',
                  type: event.type || '',
                  detail: event.detail || '',
                  player: event.player?.name || '',
                  assist: event.assist?.name || '',
                })),
                lineups: matchLineups.slice(0, 2).map(lineup => ({
                  team: lineup.team?.name || '',
                  formation: lineup.formation || '',
                  coach: lineup.coach?.name || '',
                  starters: (lineup.startXI || []).slice(0, 18).map(item => ({
                    name: item.player?.name || '',
                    position: item.player?.pos || '',
                    number: item.player?.number ?? null,
                    grid: item.player?.grid || '',
                  })),
                  substitutes: (lineup.substitutes || []).slice(0, 12).map(item => ({
                    name: item.player?.name || '',
                    position: item.player?.pos || '',
                    number: item.player?.number ?? null,
                  })),
                })),
                playerRatings: matchPlayerRatings.slice(0, 30).map(item => ({
                  name: item.player?.name || '',
                  team: item.teamName || '',
                  rating: item.playerRating ?? null,
                  minutes: item.minutesPlayed ?? null,
                  stats: item.playerStats || {},
                })),
              } : null,
            },
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success || !data.reply) {
        throw new Error(data.error || 'تعذر الحصول على رد من شرارة AI.');
      }

      setShararaAIMessages(prev => [
        ...prev,
        { role: 'assistant', text: data.reply },
      ]);
    } catch (error) {
      setShararaAIMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: 'عذراً، تعذر الاتصال بشرارة AI حالياً. تحقق من الإنترنت وحاول مجدداً.',
        },
      ]);
      console.log('Sharara AI error:', error?.message || error);
    } finally {
      setShararaAILoading(false);
    }
  };


  const Home = () => (
    <View style={{ paddingBottom: 25 }}>
      <View style={{
        backgroundColor: '#10291C',
        borderRadius: 25,
        padding: 23,
        marginBottom: 25,
        borderWidth: 1,
        borderColor: '#287A49',
        overflow: 'hidden',
      }}>
        <View style={{
          alignSelf: 'flex-end',
          backgroundColor: '#17452C',
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderRadius: 20,
          marginBottom: 17,
        }}>
          <Text style={{ color: GREEN, fontSize: 11, fontWeight: '900' }}>
            منصة كرة القدم
          </Text>
        </View>

        <Text style={{ fontSize: 43, textAlign: 'center' }}>⚽</Text>

        <Text style={{
          color: '#FFFFFF',
          fontSize: 27,
          fontWeight: '900',
          textAlign: 'center',
          marginTop: 9,
        }}>
          شرارة سبورت DZ
        </Text>

        <Text style={{
          color: '#B8D4C2',
          fontSize: 13,
          textAlign: 'center',
          marginTop: 9,
          lineHeight: 22,
        }}>
          كل عالم كرة القدم في مكان واحد
        </Text>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setTab('المباريات')}
          style={{
            backgroundColor: GREEN,
            alignSelf: 'center',
            paddingHorizontal: 25,
            paddingVertical: 12,
            borderRadius: 13,
            marginTop: 19,
          }}
        >
          <Text style={{ color: '#07110A', fontSize: 13, fontWeight: '900' }}>
            اكتشف المباريات ←
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{
        flexDirection: 'row-reverse',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 17,
      }}>
        <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '900' }}>
          الوصول السريع
        </Text>
        <Text style={{ color: MUTED, fontSize: 11 }}>اختر القسم</Text>
      </View>

      <View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 27,
      }}>
        {[
          { icon: '⚽', title: 'المباريات', tab: 'المباريات', color: '#00E676' },
          { icon: '📺', title: 'البث', tab: 'البث المباشر', color: '#42B8FF' },
          { icon: '🏆', title: 'البطولات', tab: 'البطولات', color: '#FFC857' },
          { icon: '★', title: 'المفضلة', tab: 'المفضلة', color: '#FFCB45' },
        ].map((item) => (
          <TouchableOpacity
            key={item.tab}
            activeOpacity={0.8}
            onPress={() => setTab(item.tab)}
            style={{
              width: '23%',
              alignItems: 'center',
            }}
          >
            <View style={{
              width: 59,
              height: 59,
              borderRadius: 30,
              backgroundColor: '#14271C',
              borderWidth: 1,
              borderColor: item.color,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 9,
            }}>
              <Text style={{ fontSize: 26, color: item.color }}>
                {item.icon}
              </Text>
            </View>
            <Text style={{
              color: '#E8F2EB',
              fontSize: 11,
              fontWeight: '800',
              textAlign: 'center',
            }}>
              {item.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={{
        flexDirection: 'row-reverse',
        alignItems: 'center',
        marginBottom: 15,
      }}>
        <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '900' }}>
          اكتشف خدمات شرارة
        </Text>
      </View>

      <View style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
      }}>
        {[
          {
            icon: '⚡',
            title: 'شرارة AI',
            image: require('./assets/charara-rooms/sharara-ai-card.png'),
            desc: 'مساعدك الذكي لكرة القدم',
            tab: 'شرارة AI',
            color: '#00E676',
          },
          {
            icon: '🎥',
            title: 'VAR الذكي',
            image: require('./assets/charara-rooms/var-card.png'),
            desc: 'تحليل لقطات المباريات',
            tab: 'VAR الذكي',
            color: '#43B9FF',
          },
          {
                    icon: '📊',
                    title: 'توقعات شرارة',
                    desc: 'تحليل إحصائي واحتمالات المباريات',
                    tab: 'توقعات شرارة',
                    color: '#00E676',
                  },
            {
            icon: '♙',
            title: 'حسابي',
            desc: 'إعدادات وتجربة المستخدم',
            tab: 'حسابي',
            color: '#D6B5FF',
          },
          {
            icon: '🏆',
            title: 'عالم البطولات',
            desc: 'الترتيب ومتابعة المنافسات',
            tab: 'البطولات',
            color: '#FFC857',
          },
        ].map((item, index) => (
          <TouchableOpacity
            key={item.title}
            activeOpacity={0.82}
            onPress={() => setTab(item.tab)}
            style={{
              width: '48%',
              minHeight: 137,
              backgroundColor: '#111A15',
              borderRadius: 18,
              borderWidth: 1,
              borderColor: '#294735',
              padding: 15,
              marginBottom: 13,
              alignItems: 'flex-end',
              justifyContent: 'center',
            }}
          >
            <View style={{
              width: 42,
              height: 42,
              borderRadius: 13,
              backgroundColor: '#1A3022',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
            }}>
              {item.image ? <Image source={item.image} style={{ width: 42, height: 42, borderRadius: 13 }} resizeMode="cover" /> : <Text style={{ fontSize: 23 }}>{item.icon}</Text>}
            </View>
            <Text style={{
              color: item.color,
              fontSize: 14,
              fontWeight: '900',
              textAlign: 'right',
            }}>
              {item.title}
            </Text>
            <Text style={{
              color: MUTED,
              fontSize: 10,
              marginTop: 7,
              textAlign: 'right',
            }}>
              {item.desc}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={{
        color: '#789889',
        fontSize: 11,
        textAlign: 'center',
        marginTop: 8,
      }}>
        شرارة سبورت DZ - شغف كرة القدم
      </Text>
    </View>
  );

  const FavoritesPage = () => (
    <View style={{ paddingBottom: 20 }}>
      <View style={{
        backgroundColor: '#101A14',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#245235',
        padding: 20,
        marginBottom: 16,
      }}>
        <Text style={{ color: GREEN, fontSize: 23, fontWeight: '900', textAlign: 'right' }}>
          ⭐ الفرق المفضلة
        </Text>
        <Text style={{ color: MUTED, fontSize: 13, textAlign: 'right', marginTop: 8 }}>
          تابع فرقك المفضلة بسهولة. يمكنك إضافة الفرق أو إزالتها من نجمة المباراة.
        </Text>
        <Text style={{ color: '#FFD700', fontSize: 15, fontWeight: '900', textAlign: 'right', marginTop: 12 }}>
          عدد الفرق: {favoriteTeams.length}
        </Text>
      </View>

      {favoriteTeams.length > 0 ? favoriteTeams.map((team, index) => (
        <View key={`${team}-${index}`} style={{
          backgroundColor: '#111A15',
          borderRadius: 14,
          borderWidth: 1,
          borderColor: '#294735',
          padding: 15,
          marginBottom: 10,
          flexDirection: 'row',
          alignItems: 'center',
        }}>
          <TouchableOpacity
            onPress={() => toggleFavoriteTeam(team)}
            style={{ padding: 8 }}
          >
            <Text style={{ color: '#FF6B6B', fontSize: 20 }}>✕</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '900' }}>
              {team}
            </Text>
            <Text style={{ color: MUTED, fontSize: 11, marginTop: 4 }}>
              فريق ضمن مفضلتك
            </Text>
          </View>
          <Text style={{ color: '#FFD700', fontSize: 25, marginLeft: 12 }}>★</Text>
        </View>
      )) : (
        <View style={{
          backgroundColor: '#111A15',
          borderRadius: 16,
          padding: 25,
          alignItems: 'center',
        }}>
          <Text style={{ fontSize: 38 }}>⭐</Text>
          <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900', marginTop: 12 }}>
            لا توجد فرق مفضلة بعد
          </Text>
          <Text style={{ color: MUTED, textAlign: 'center', marginTop: 8, lineHeight: 22 }}>
            افتح المباريات واضغط على النجمة بجانب اسم الفريق لإضافته هنا.
          </Text>
          <TouchableOpacity
            onPress={() => setTab('المباريات')}
            style={{ backgroundColor: '#153D27', padding: 13, borderRadius: 10, marginTop: 18 }}
          >
            <Text style={{ color: GREEN, fontWeight: '900' }}>انتقل إلى المباريات</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );



  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar backgroundColor={BG} barStyle="light-content" />

      <Header />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {internalMatchUrl ? (
          <View style={{ height: 650, backgroundColor: PANEL, borderRadius: 14, overflow: 'hidden', marginBottom: 15 }}>
            <TouchableOpacity
              onPress={() => setInternalMatchUrl('')}
              style={{ backgroundColor: '#153D27', padding: 14, alignItems: 'center' }}
            >
              <Text style={{ color: GREEN, fontWeight: '900' }}>
                ← العودة إلى المباريات
              </Text>
            </TouchableOpacity>

            <WebView
              source={{ uri: internalMatchUrl }}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              allowsFullscreenVideo={true}
              setSupportMultipleWindows={false}
              javaScriptCanOpenWindowsAutomatically={false}
              startInLoadingState={true}
              style={{ flex: 1, backgroundColor: BG }}
            />
          </View>
        ) : selectedMatch ? (
          <>
          <ImageBackground
            source={{ uri: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1400&q=85' }}
            style={{
              borderRadius: 22,
              overflow: 'hidden',
              marginBottom: 18,
              borderWidth: 1,
              borderColor: '#27834A',
            }}
            imageStyle={{ opacity: 0.72 }}
          >
            <View style={{
              backgroundColor: 'rgba(3,16,9,0.78)',
              padding: 17,
            }}>
              <View style={{ flexDirection: 'row-reverse', justifyContent: 'center', alignItems: 'center', marginBottom: 17 }}>
                <View style={{
                  backgroundColor: 'rgba(0,230,118,0.15)',
                  borderWidth: 1,
                  borderColor: '#00A854',
                  borderRadius: 22,
                  paddingVertical: 9,
                  paddingHorizontal: 18,
                }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 14, textAlign: 'center' }}>
                    🏆 {selectedMatch.league || 'بطولة غير محددة'}
                  </Text>
                </View>
              </View>

              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-around',
                minHeight: 145,
              }}>
                <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4 }}>
                  <TeamLogo uri={selectedMatch.homeLogo} size={76} style={{ marginBottom: 10 }} />
                  <Text style={{ color: '#FFFFFF', fontWeight: '900', textAlign: 'center', fontSize: 14 }}>
                    {selectedMatch.home || 'الفريق الأول'}
                  </Text>
                </View>

                <View style={{ alignItems: 'center', justifyContent: 'center', minWidth: 116 }}>
                  <View style={{
                    backgroundColor: 'rgba(0,0,0,0.78)',
                    borderWidth: 1,
                    borderColor: '#36764B',
                    borderRadius: 17,
                    paddingVertical: 12,
                    paddingHorizontal: 15,
                    minWidth: 112,
                    alignItems: 'center',
                  }}>
                    <Text style={{
                      color: '#FFFFFF',
                      fontSize: 34,
                      fontWeight: '900',
                      writingDirection: 'ltr',
                    }}>
                      {Array.isArray(selectedMatch.score) && selectedMatch.score.length >= 2
                        ? `${selectedMatch.score[0]} - ${selectedMatch.score[1]}`
                        : 'VS'}
                    </Text>
                  </View>
                  <View style={{
                    backgroundColor: GREEN,
                    borderRadius: 18,
                    paddingVertical: 6,
                    paddingHorizontal: 13,
                    marginTop: 11,
                  }}>
                    <Text style={{ color: '#06200F', fontSize: 12, fontWeight: '900' }}>
                      {translateFixtureStatus(fixtureStatus) || selectedMatch.status || 'موعد المباراة'}
                    </Text>
                  </View>
                  <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800', marginTop: 7 }}>
                    ◷ {selectedMatch.time || '--:--'}
                  </Text>
                </View>

                <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4 }}>
                  <TeamLogo uri={selectedMatch.awayLogo} size={76} style={{ marginBottom: 10 }} />
                  <Text style={{ color: '#FFFFFF', fontWeight: '900', textAlign: 'center', fontSize: 14 }}>
                    {selectedMatch.away || 'الفريق الثاني'}
                  </Text>
                </View>
              </View>

              <View style={{
                marginTop: 17,
                paddingTop: 11,
                borderTopWidth: 1,
                borderTopColor: 'rgba(0,230,118,0.35)',
              }}>
                <Text style={{ color: '#B9D9C3', fontSize: 11, textAlign: 'center', fontWeight: '700' }}>
                  شرارة سبورت DZ • تفاصيل المباراة
                </Text>
              </View>
            </View>
          </ImageBackground>

            <View style={{ backgroundColor: '#101A14', borderRadius: 18, padding: 16, marginTop: 20, marginBottom: 12, borderWidth: 1, borderColor: '#245A38' }}>

<TouchableOpacity
  onPress={() => setOpenedMatchSections(prev => ({ ...prev, players: !prev.players }))}
  style={{ backgroundColor: '#153D27', borderRadius: 12, padding: 13, alignItems: 'center', marginBottom: 10 }}
>
  <Text style={{ color: GREEN, fontSize: 16, fontWeight: '900', textAlign: 'center' }}>
    ⭐ أفضل لاعب وتقييمات اللاعبين
    {'\n'}{openedMatchSections.players ? 'إخفاء التفاصيل ▲' : 'عرض التفاصيل ▼'}
  </Text>
</TouchableOpacity>
{openedMatchSections.players ? (
  <>


  {playersLoading ? (
    <Text style={{ color: MUTED, textAlign: 'center', padding: 12 }}>
      جارٍ تحميل تقييمات اللاعبين...
    </Text>
  ) : matchPlayerRatings.length > 0 ? (
    <>
      <View style={{ backgroundColor: '#172A1D', borderRadius: 15, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#397849', marginBottom: 14 }}>
        <Text style={{ color: '#FFD700', fontSize: 14, fontWeight: '900', marginBottom: 10 }}>
          🏆 رجل المباراة حسب التقييم
        </Text>
        {matchPlayerRatings[0].player?.photo ? (
          <Image source={{ uri: matchPlayerRatings[0].player.photo }} style={{ width: 76, height: 76, borderRadius: 38, marginBottom: 9, backgroundColor: '#26382B' }} />
        ) : null}
        <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '900', textAlign: 'center' }}>
          {matchPlayerRatings[0].player?.name || 'لاعب'}
        </Text>
        <Text style={{ color: MUTED, marginTop: 4 }}>
          {matchPlayerRatings[0].teamName}
        </Text>
        <Text style={{ color: '#FFD700', fontSize: 25, fontWeight: '900', marginTop: 8 }}>
          {matchPlayerRatings[0].playerRating.toFixed(1)} / 10
        </Text>
        <Text style={{ color: MUTED, fontSize: 12, marginTop: 4 }}>
          {matchPlayerRatings[0].minutesPlayed} دقيقة لعب
        </Text>
        <Text style={{ color: '#D5E5D9', fontSize: 11, textAlign: 'center', marginTop: 10, lineHeight: 23 }}>
          ⚽ أهداف: {matchPlayerRatings[0].playerStats?.goals ?? '--'}  •  🅰️ حاسمة: {matchPlayerRatings[0].playerStats?.assists ?? '--'}
          {"\n"}🎯 تسديدات: {matchPlayerRatings[0].playerStats?.shotsOnTarget ?? '--'}/{matchPlayerRatings[0].playerStats?.shots ?? '--'}  •  📊 تمريرات: {matchPlayerRatings[0].playerStats?.passes ?? '--'}
          {"\n"}دقة التمرير: {matchPlayerRatings[0].playerStats?.passAccuracy == null ? '--' : matchPlayerRatings[0].playerStats.passAccuracy + '%'}  •  🛡️ افتكاكات: {matchPlayerRatings[0].playerStats?.tackles ?? '--'}
          {"\n"}🟨 {matchPlayerRatings[0].playerStats?.yellowCards ?? '--'}  •  🟥 {matchPlayerRatings[0].playerStats?.redCards ?? '--'}
        </Text>
      </View>

      {matchPlayerRatings.length > 1 ? (
        <>
          <Text style={{ color: GREEN, fontWeight: '900', textAlign: 'center', marginBottom: 8 }}>
            أعلى تقييمات اللاعبين
          </Text>
          {matchPlayerRatings.slice(1, 5).map((item, index) => (
            <View key={item.player?.id || index} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#293A30' }}>
              {item.player?.photo ? (
                <Image source={{ uri: item.player.photo }} style={{ width: 38, height: 38, borderRadius: 19, marginLeft: 10, backgroundColor: '#26382B' }} />
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800', textAlign: 'right' }}>
                  {item.player?.name || 'لاعب'}
                </Text>
                <Text style={{ color: MUTED, fontSize: 11, textAlign: 'right', marginTop: 3 }}>
                  {item.teamName} • {item.minutesPlayed} دقيقة
                </Text>
                <Text style={{ color: '#AFC2B5', fontSize: 10, textAlign: 'right', marginTop: 5, lineHeight: 19 }}>
                  ⚽ {item.playerStats?.goals ?? '--'}  •  🅰️ {item.playerStats?.assists ?? '--'}  •  🎯 {item.playerStats?.shotsOnTarget ?? '--'}/{item.playerStats?.shots ?? '--'}
                  {"\n"}📊 {item.playerStats?.passes ?? '--'} تمريرة  •  دقة {item.playerStats?.passAccuracy == null ? '--' : item.playerStats.passAccuracy + '%'}  •  🛡️ {item.playerStats?.tackles ?? '--'}
                  {"\n"}🟨 {item.playerStats?.yellowCards ?? '--'}  •  🟥 {item.playerStats?.redCards ?? '--'}
                </Text>
              </View>
              <Text style={{ color: GREEN, fontWeight: '900', fontSize: 16, marginRight: 10 }}>
                {item.playerRating.toFixed(1)}
              </Text>
            </View>
          ))}
        </>
      ) : null}
    </>
  ) : (
    <Text style={{ color: MUTED, textAlign: 'center', padding: 10 }}>
      تقييمات اللاعبين غير متاحة لهذه المباراة حاليًا.
    </Text>
  )}
  </>
) : null}
</View>

<View style={{ backgroundColor: '#0B120E', borderRadius: 16, padding: 16, marginTop: 22, marginBottom: 10, borderWidth: 1, borderColor: '#203D2B' }}>
              <TouchableOpacity
  onPress={() => setOpenedMatchSections(prev => ({ ...prev, lineups: !prev.lineups }))}
  style={{ backgroundColor: '#153D27', borderRadius: 12, padding: 13, alignItems: 'center', marginBottom: 10 }}
>
  <Text style={{ color: GREEN, fontSize: 16, fontWeight: '900', textAlign: 'center' }}>
    📋 التشكيلة الرسمية
    {'\n'}{openedMatchSections.lineups ? 'إخفاء التشكيلة ▲' : 'عرض التشكيلة ▼'}
  </Text>
</TouchableOpacity>
{openedMatchSections.lineups ? (
  <>


              {lineupsLoading ? (
                <Text style={{ color: MUTED, textAlign: 'center' }}>
                  جارٍ تحميل التشكيلة...
                </Text>
              ) : matchLineups.length > 0 ? (
                matchLineups.map((lineup, lineupIndex) => (
                  <View key={lineup.team?.id || lineupIndex} style={{ marginBottom: 18 }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900', textAlign: 'center', marginBottom: 6 }}>
                      {lineup.team?.name || `الفريق ${lineupIndex + 1}`}
                    </Text>

                    <Text style={{ color: GREEN, textAlign: 'center', fontWeight: '800', marginBottom: 5 }}>
                      خطة اللعب: {lineup.formation || '--'}
                    </Text>

                    <Text style={{ color: MUTED, textAlign: 'center', marginBottom: 12 }}>
                      المدرب: {lineup.coach?.name || 'غير متوفر'}
                    </Text>


                    {(() => {
                      const originalPlayers = (lineup.startXI || []).map((item, index) => ({
  player: item.player || {},
  index,
}));

const hasCompleteGrid = originalPlayers.length > 0 &&
  originalPlayers.every(entry => {
    const parts = String(entry.player.grid || '').split(':').map(Number);
    return parts.length === 2 &&
      Number.isFinite(parts[0]) &&
      Number.isFinite(parts[1]) &&
      parts[0] >= 1 &&
      parts[1] >= 1;
  });

let pitchPlayers;

if (hasCompleteGrid) {
  pitchPlayers = originalPlayers.map(entry => {
    const parts = String(entry.player.grid).split(':').map(Number);
    return {
      ...entry,
      row: parts[0],
      col: parts[1],
    };
  });
} else {
  const groups = [
    { rank: 1, test: /GOALKEEPER|KEEPER|\\bGK\\b/ },
    { rank: 2, test: /DEFENDER|\\bDEF\\b/ },
    { rank: 3, test: /MIDFIELDER|\\bMID\\b/ },
    { rank: 4, test: /FORWARD|ATTACKER|STRIKER|\\bFWD\\b/ },
  ];

  pitchPlayers = originalPlayers.map(entry => {
    const position = String(entry.player.pos || '').toUpperCase();
    const group = groups.find(item => item.test.test(position));
    return {
      ...entry,
      row: group ? group.rank : 3,
    };
  });

  pitchPlayers.forEach((entry, index) => {
    const sameLine = pitchPlayers.filter(item => item.row === entry.row);
    entry.col = sameLine.indexOf(entry) + 1;
  });
}

if (pitchPlayers.length === 0) {
  return (
    <Text style={{ color: MUTED, textAlign: 'center', marginBottom: 12 }}>
      التشكيلة غير متوفرة.
    </Text>
  );
}

const maxRow = Math.max(...pitchPlayers.map(p => p.row));
const maxCol = Math.max(...pitchPlayers.map(p => p.col));

                      return (
                        <View style={{
                          height: 290,
                          backgroundColor: '#126B3B',
                          borderWidth: 2,
                          borderColor: '#A8D5B5',
                          borderRadius: 12,
                          marginBottom: 18,
                          overflow: 'hidden',
                          position: 'relative',
                        }}>
                          {[0, 1, 2, 3, 4].map((stripe) => (
                            <View
                              key={`grass-${stripe}`}
                              style={{
                                position: 'absolute',
                                top: `${stripe * 20}%`,
                                left: 0,
                                right: 0,
                                height: '10%',
                                backgroundColor: stripe % 2 === 0
                                  ? '#167342'
                                  : '#126B3B',
                              }}
                            />
                          ))}
                          <View style={{
                            position: 'absolute',
                            top: '50%',
                            left: 0,
                            right: 0,
                            height: 1,
                            backgroundColor: '#A8D5B5',
                          }} />
                          <View style={{
                            position: 'absolute',
                            width: 76,
                            height: 76,
                            borderRadius: 38,
                            borderWidth: 1,
                            borderColor: '#A8D5B5',
                            top: '37%',
                            left: '50%',
                            marginLeft: -38,
                          }} />
                          <View style={{
                            position: 'absolute',
                            top: 0,
                            left: '25%',
                            right: '25%',
                            height: 28,
                            borderWidth: 1,
                            borderTopWidth: 0,
                            borderColor: '#A8D5B5',
                          }} />
                          <View style={{
                            position: 'absolute',
                            bottom: 0,
                            left: '25%',
                            right: '25%',
                            height: 28,
                            borderWidth: 1,
                            borderBottomWidth: 0,
                            borderColor: '#A8D5B5',
                          }} />

                          <View style={{
                            position: 'absolute',
                            top: 0,
                            left: '39%',
                            right: '39%',
                            height: 10,
                            borderWidth: 1,
                            borderTopWidth: 0,
                            borderColor: '#A8D5B5',
                          }} />
                          <View style={{
                            position: 'absolute',
                            bottom: 0,
                            left: '39%',
                            right: '39%',
                            height: 10,
                            borderWidth: 1,
                            borderBottomWidth: 0,
                            borderColor: '#A8D5B5',
                          }} />

                          {pitchPlayers.map((entry) => {
                            const left = maxCol === 1
                              ? 50
                              : 8 + ((entry.col - 1) / (maxCol - 1)) * 84;
                            const rowPosition = maxRow === 1
                              ? 50
                              : 8 + ((entry.row - 1) / (maxRow - 1)) * 84;
                            const top = lineupIndex % 2 === 0
                              ? rowPosition
                              : 100 - rowPosition;

                            const ratingPlayer = matchPlayerRatings.find(
                              item => String(item.player?.id) === String(entry.player.id)
                            );
                            const playerPhoto = ratingPlayer?.player?.photo || entry.player.photo;
                            const playerNumber = entry.player.number ?? entry.index + 1;

                            return (
                              <TouchableOpacity
                                key={entry.player.id || entry.index}
                                activeOpacity={0.8}
                                onPress={() => setSelectedPlayer({
                                  ...entry.player,
                                  photo: playerPhoto,
                                  teamName: lineup.team?.name || '',
                                  rating: ratingPlayer?.playerRating ?? null,
                                  stats: ratingPlayer?.playerStats || null,
                                  minutesPlayed: ratingPlayer?.minutesPlayed ?? 0,
                                })}
                                style={{
                                  position: 'absolute',
                                  left: `${left}%`,
                                  top: `${top}%`,
                                  width: 68,
                                  marginLeft: -34,
                                  marginTop: -15,
                                  alignItems: 'center',
                                  zIndex: 2,
                                }}
                              >
                                {playerPhoto ? (
                                  <View style={{ width: 36, height: 36, position: 'relative' }}>
                                    <Image
                                      source={{ uri: playerPhoto }}
                                      style={{
                                        width: 36,
                                        height: 36,
                                        borderRadius: 18,
                                        borderWidth: 2,
                                        borderColor: '#D8F5DF',
                                        backgroundColor: '#FFFFFF',
                                      }}
                                    />
                                    <View style={{
                                      position: 'absolute',
                                      bottom: -3,
                                      right: -5,
                                      minWidth: 17,
                                      height: 17,
                                      borderRadius: 9,
                                      backgroundColor: '#FFFFFF',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      borderWidth: 1,
                                      borderColor: '#087A48',
                                    }}>
                                      <Text style={{ color: '#087A48', fontSize: 9, fontWeight: '900' }}>
                                        {playerNumber}
                                      </Text>
                                    </View>
                                  </View>
                                ) : (
                                  <View style={{
                                    minWidth: 27,
                                    height: 27,
                                    borderRadius: 15,
                                    backgroundColor: '#FFFFFF',
                                    borderWidth: 2,
                                    borderColor: '#D8F5DF',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}>
                                    <Text style={{ color: '#087A48', fontSize: 11, fontWeight: '900' }}>
                                      {playerNumber}
                                    </Text>
                                  </View>
                                )}
                                <Text
                                  numberOfLines={2}
                                  style={{
                                    color: '#FFFFFF',
                                    fontSize: 9,
                                    fontWeight: '900',
                                    backgroundColor: '#084D2B',
                                    paddingHorizontal: 3,
                                    borderRadius: 4,
                                    maxWidth: 68,
                                    lineHeight: 11,
                                    textAlign: 'center',
                                  }}
                                >
                                  {entry.player.name || 'لاعب'}
                                </Text>
                                {ratingPlayer && Number.isFinite(ratingPlayer.playerRating) ? (
                                  <View style={{
                                    marginTop: 2,
                                    paddingHorizontal: 5,
                                    paddingVertical: 1,
                                    borderRadius: 5,
                                    backgroundColor: ratingPlayer.playerRating >= 8 ? '#3D3108' : ratingPlayer.playerRating >= 7 ? '#0B3D25' : '#263238',
                                    borderWidth: 1,
                                    borderColor: ratingPlayer.playerRating >= 8 ? '#FFD700' : ratingPlayer.playerRating >= 7 ? '#00E676' : '#9EADB5',
                                  }}>
                                    <Text style={{
                                      color: ratingPlayer.playerRating >= 8 ? '#FFD700' : ratingPlayer.playerRating >= 7 ? '#00E676' : '#CFD8DC',
                                      fontSize: 9,
                                      fontWeight: '900',
                                    }}>
                                      ★ {ratingPlayer.playerRating.toFixed(1)}
                                    </Text>
                                  </View>
                                ) : null}
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      );
                    })()}

                    <Text style={{ color: GREEN, fontWeight: '900', textAlign: 'center', marginBottom: 8 }}>
                      التشكيلة الأساسية
                    </Text>

                    {(lineup.startXI || []).map((item, playerIndex) => {
                      const player = item.player || {};
                      const positions = {
                        G: 'حارس',
                        D: 'دفاع',
                        M: 'وسط',
                        F: 'هجوم'
                      };

                      return (
                        <View key={player.id || playerIndex} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#293A30' }}>
                          <Text style={{ color: '#FFFFFF', flex: 1, textAlign: 'right' }}>
                            {player.name || 'لاعب'}
                          </Text>
                          <Text style={{ color: GREEN, marginHorizontal: 10, fontWeight: '900' }}>
                            #{player.number ?? '--'}
                          </Text>
                          <Text style={{ color: MUTED, width: 55, textAlign: 'left' }}>
                            {positions[player.pos] || player.pos || '--'}
                          </Text>
                        </View>
                      );
                    })}

                    <Text style={{ color: GREEN, fontWeight: '900', textAlign: 'center', marginTop: 14, marginBottom: 8 }}>
                      اللاعبون الاحتياطيون
                    </Text>

                    {(lineup.substitutes || []).length > 0 ? (
                      lineup.substitutes.map((item, playerIndex) => {
                        const player = item.player || {};
                        return (
                          <View key={player.id || playerIndex} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#293A30' }}>
                            <Text style={{ color: '#FFFFFF', flex: 1, textAlign: 'right' }}>
                              {player.name || 'لاعب'}
                            </Text>
                            <Text style={{ color: GREEN, marginHorizontal: 10, fontWeight: '900' }}>
                              #{player.number ?? '--'}
                            </Text>
                            <Text style={{ color: MUTED, width: 55, textAlign: 'left' }}>
                              {player.pos || '--'}
                            </Text>
                          </View>
                        );
                      })
                    ) : (
                      <Text style={{ color: MUTED, textAlign: 'center' }}>
                        لا توجد أسماء احتياطية متاحة.
                      </Text>
                    )}
                  </View>
                ))
              ) : (
                <Text style={{ color: MUTED, textAlign: 'center' }}>
                  {lineupsError || 'لم تُعلن التشكيلة الرسمية بعد.'}
                </Text>
              )}
</>
) : null}
            </View>

            <View style={{ backgroundColor: '#17231B', borderRadius: 14, padding: 14, marginTop: 18, marginBottom: 8, borderWidth: 1, borderColor: '#294735' }}>
              <TouchableOpacity
  onPress={() => setOpenedMatchSections(prev => ({ ...prev, stats: !prev.stats }))}
  style={{ backgroundColor: '#153D27', borderRadius: 12, padding: 13, alignItems: 'center', marginBottom: 10 }}
>
  <Text style={{ color: GREEN, fontSize: 16, fontWeight: '900', textAlign: 'center' }}>
    📊 مقارنة أداء الفريقين
    {'\n'}{openedMatchSections.stats ? 'إخفاء الإحصائيات ▲' : 'عرض الإحصائيات ▼'}
  </Text>
</TouchableOpacity>
{openedMatchSections.stats ? (
  <>

              {statsLoading ? (
                <Text style={{ color: MUTED, textAlign: 'center' }}>جارٍ تحميل الإحصائيات...</Text>
              ) : matchStats.length === 2 ? (
                <>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}>
                    <Text style={{ color: GREEN, fontWeight: '900', flex: 1, textAlign: 'left' }}>{matchStats[0].team?.name || 'الفريق الأول'}</Text>
                    <Text style={{ color: GREEN, fontWeight: '900', flex: 1, textAlign: 'right' }}>{matchStats[1].team?.name || 'الفريق الثاني'}</Text>
                  </View>
                  {[...matchStats[0].statistics].sort((a, b) => {
                    const priority = [
                      /ball possession/i,
                      /total shots/i,
                      /shots on goal|shots on target/i,
                      /corner kicks/i,
                      /total passes/i,
                      /passes accurate|pass accuracy/i,
                      /shots insidebox/i,
                      /shots outsidebox/i,
                      /fouls/i,
                      /yellow cards/i,
                      /red cards/i,
                      /offsides/i,
                      /goalkeeper saves/i,
                    ];
                    const rank = type => {
                      const index = priority.findIndex(pattern => pattern.test(String(type)));
                      return index < 0 ? priority.length : index;
                    };
                    return rank(a.type) - rank(b.type);
                  }).map((stat, index) => {
                    const other = matchStats[1].statistics.find(item => item.type === stat.type);
                    const raw1 = stat.value;
                    const raw2 = other?.value;
                    const numberValue = value => {
                      if (value == null || value === '--') return null;
                      const parsed = Number(String(value).replace('%', '').replace(',', '.'));
                      return Number.isFinite(parsed) ? parsed : null;
                    };
                    const n1 = numberValue(raw1);
                    const n2 = numberValue(raw2);
                    const comparable = n1 !== null && n2 !== null && n1 + n2 > 0;
                    const percent1 = comparable ? (n1 / (n1 + n2)) * 100 : 50;
                    const percent2 = 100 - percent1;
                    const lowerIsBetter = /fouls|offsides|yellow cards|red cards|أخطاء|تسلل|بطاقات/i.test(String(stat.type));
                    const winner = !comparable || n1 === n2 ? 0 : ((n1 > n2) !== lowerIsBetter ? 1 : 2);

                    return (
                      <View key={stat.type || index} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#293A30' }}>
                        <Text style={{ color: '#FFFFFF', textAlign: 'center', fontWeight: '800', marginBottom: 9 }}>{stat.type}</Text>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={{ color: winner === 1 ? GREEN : '#FFFFFF', fontWeight: '900', fontSize: 15 }}>{raw1 ?? '--'} {winner === 1 ? '▲' : ''}</Text>
                          <Text style={{ color: winner === 2 ? GREEN : '#FFFFFF', fontWeight: '900', fontSize: 15 }}>{raw2 ?? '--'} {winner === 2 ? '▲' : ''}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', height: 8, borderRadius: 8, overflow: 'hidden', backgroundColor: '#26382B', marginTop: 8 }}>
                          <View style={{ width: `${percent1}%`, backgroundColor: winner === 1 ? GREEN : '#668B70' }} />
                          <View style={{ width: `${percent2}%`, backgroundColor: winner === 2 ? GREEN : '#668B70' }} />
                        </View>
                        {winner !== 0 ? (
                          <Text style={{ color: GREEN, textAlign: 'center', fontSize: 10, marginTop: 5 }}>
                            {winner === 1 ? 'الأفضل: ' + (matchStats[0].team?.name || 'الفريق الأول') : 'الأفضل: ' + (matchStats[1].team?.name || 'الفريق الثاني')}
                          </Text>
                        ) : null}
                      </View>
                    );
                  })}
                </>
              ) : (
                <Text style={{ color: MUTED, textAlign: 'center', fontWeight: '700' }}>
                  {statsError || 'الإحصائيات غير متاحة حاليًا لهذه المباراة'}
                </Text>
              )}
            </>
) : null}
</View>


{matchStats.length === 2 ? (() => {
  const getMetric = (team, pattern) => {
    const item = (team.statistics || []).find(stat => pattern.test(String(stat.type || '')));
    if (!item || item.value == null || item.value === '--') return null;
    const value = Number(String(item.value).replace('%', '').replace(',', '.'));
    return Number.isFinite(value) ? value : null;
  };

  const definitions = [
    { name: 'إجمالي التسديدات', pattern: /^total shots$/i, weight: 1 },
    { name: 'التسديدات على المرمى', pattern: /shots on goal|shots on target/i, weight: 2 },
    { name: 'الركنيات', pattern: /corner kicks/i, weight: 1.5 },
    { name: 'التسديدات داخل المنطقة', pattern: /shots insidebox/i, weight: 1.5 },
  ];

  const factors = definitions.map(item => ({
    ...item,
    first: getMetric(matchStats[0], item.pattern),
    second: getMetric(matchStats[1], item.pattern),
  })).filter(item => item.first !== null && item.second !== null);

  if (factors.length === 0) {
    return (
      <View style={{ backgroundColor: '#17231B', borderRadius: 16, padding: 16, marginTop: 14, marginBottom: 10, borderWidth: 1, borderColor: '#294735' }}>
        <TouchableOpacity
  onPress={() => setOpenedMatchSections(prev => ({ ...prev, pressure: !prev.pressure }))}
  style={{ backgroundColor: '#153D27', borderRadius: 12, padding: 13, alignItems: 'center', marginBottom: 10 }}
>
  <Text style={{ color: GREEN, fontSize: 16, fontWeight: '900', textAlign: 'center' }}>
    📈 مؤشر الضغط الهجومي
    {'\n'}{openedMatchSections.pressure ? 'إخفاء المؤشر ▲' : 'عرض المؤشر ▼'}
  </Text>
</TouchableOpacity>
{openedMatchSections.pressure ? (
  <>

        <Text style={{ color: MUTED, textAlign: 'center', marginTop: 10 }}>لا تتوفر بيانات هجومية مشتركة كافية لحساب المؤشر.</Text>
      </>
) : null}
</View>
    );
  }

  const score1 = factors.reduce((sum, item) => sum + item.first * item.weight, 0);
  const score2 = factors.reduce((sum, item) => sum + item.second * item.weight, 0);
  const total = score1 + score2;
  const percent1 = total > 0 ? score1 / total * 100 : 50;
  const percent2 = 100 - percent1;
  const winner = score1 === score2 ? 0 : score1 > score2 ? 1 : 2;

  return (
    <View style={{ backgroundColor: '#17231B', borderRadius: 14, padding: 14, marginTop: 12, marginBottom: 8, borderWidth: 1, borderColor: '#294735' }}>
      <TouchableOpacity
  onPress={() => setOpenedMatchSections(prev => ({ ...prev, pressure: !prev.pressure }))}
  style={{ backgroundColor: '#153D27', borderRadius: 12, padding: 13, alignItems: 'center', marginBottom: 10 }}
>
  <Text style={{ color: GREEN, fontSize: 16, fontWeight: '900', textAlign: 'center' }}>
    📈 مؤشر الضغط الهجومي
    {'\n'}{openedMatchSections.pressure ? 'إخفاء المؤشر ▲' : 'عرض المؤشر ▼'}
  </Text>
</TouchableOpacity>
{openedMatchSections.pressure ? (
  <>

      <Text style={{ color: MUTED, fontSize: 11, textAlign: 'center', marginBottom: 14 }}>مؤشر تقديري محسوب من إحصائيات المباراة المتاحة</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={{ color: '#FFFFFF', flex: 1, textAlign: 'left', fontWeight: '800' }}>{matchStats[0].team?.name || 'الفريق الأول'}</Text>
        <Text style={{ color: '#FFFFFF', flex: 1, textAlign: 'right', fontWeight: '800' }}>{matchStats[1].team?.name || 'الفريق الثاني'}</Text>
      </View>
      <View style={{ flexDirection: 'row', height: 16, borderRadius: 9, overflow: 'hidden', backgroundColor: '#26382B' }}>
        <View style={{ width: percent1 + '%', backgroundColor: winner === 1 ? GREEN : '#668B70' }} />
        <View style={{ width: percent2 + '%', backgroundColor: winner === 2 ? GREEN : '#668B70' }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, marginBottom: 12 }}>
        <Text style={{ color: GREEN, fontWeight: '900' }}>{Math.round(percent1)}%</Text>
        <Text style={{ color: GREEN, fontWeight: '900' }}>{Math.round(percent2)}%</Text>
      </View>
      <Text style={{ color: winner === 0 ? MUTED : GREEN, textAlign: 'center', fontWeight: '900', marginBottom: 10 }}>
        {winner === 0 ? 'الضغط الهجومي متعادل حسب البيانات المتاحة' : 'ضغط هجومي أكبر: ' + (matchStats[winner - 1].team?.name || 'الفريق')}
      </Text>
      {factors.map((item, index) => (
        <View key={item.name} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 10, marginTop: 6, backgroundColor: '#111A15', borderRadius: 10, borderWidth: 1, borderColor: '#294735' }}>
          <Text style={{ color: '#FFFFFF', flex: 1, textAlign: 'left' }}>{item.first}</Text>
          <Text style={{ color: MUTED, flex: 2, textAlign: 'center' }}>{item.name}</Text>
          <Text style={{ color: '#FFFFFF', flex: 1, textAlign: 'right' }}>{item.second}</Text>
        </View>
      ))}
    </>
) : null}
</View>
  );
})() : null}


{(() => {
  const periods = [
    { label: '0–15', min: 0, max: 15 },
    { label: '16–30', min: 16, max: 30 },
    { label: '31–45+', min: 31, max: 45 },
    { label: '46–60', min: 46, max: 60 },
    { label: '61–75', min: 61, max: 75 },
    { label: '76–90+', min: 76, max: Infinity },
  ];

  const firstTeam = matchStats[0]?.team || {};
  const secondTeam = matchStats[1]?.team || {};

  const getTeamIndex = event => {
    const id = event.team?.id;
    const name = String(event.team?.name || '');

    if (id != null && String(id) === String(firstTeam.id)) return 0;
    if (id != null && String(id) === String(secondTeam.id)) return 1;
    if (name && name === String(firstTeam.name || '')) return 0;
    if (name && name === String(secondTeam.name || '')) return 1;
    return -1;
  };

  const getSymbol = event => {
    const type = String(event.type || '');
    const detail = String(event.detail || '');
    if (/goal/i.test(type)) return '⚽';
    if (/card/i.test(type)) return /red/i.test(detail) ? '🟥' : '🟨';
    if (/subst/i.test(type)) return '🔄';
    return '•';
  };

  const events = matchEvents.filter(event =>
    Number.isFinite(Number(event.time?.elapsed))
  );

  return (
    <View style={{ backgroundColor: '#17231B', borderRadius: 16, padding: 16, marginTop: 14, marginBottom: 10, borderWidth: 1, borderColor: '#294735' }}>

      <TouchableOpacity
        onPress={() => setOpenedMatchSections(prev => ({ ...prev, timeline: !prev.timeline }))}
        style={{ backgroundColor: '#203D2A', borderRadius: 10, padding: 12, alignItems: 'center', marginBottom: 12 }}
      >
        <Text style={{ color: GREEN, fontWeight: '900', fontSize: 15 }}>
          📊 توزيع أحداث المباراة حسب الدقائق
        </Text>
        <Text style={{ color: '#FFFFFF', fontSize: 12, marginTop: 5 }}>
          {openedMatchSections.timeline ? 'إخفاء الرسم ▲' : 'عرض الرسم ▼'}
        </Text>
      </TouchableOpacity>
      {openedMatchSections.timeline ? (
      <>
      <Text style={{ color: GREEN, fontSize: 19, fontWeight: '900', textAlign: 'center', marginBottom: 8 }}>
        📊 توزيع أحداث المباراة حسب الدقائق
      </Text>
      <Text style={{ color: MUTED, fontSize: 11, textAlign: 'center', marginBottom: 14 }}>
        توزيع الأحداث المسجلة فعلياً خلال فترات المباراة
      </Text>

      {events.length > 0 ? periods.map(period => {
        const periodEvents = events.filter(event => {
          const minute = Number(event.time.elapsed);
          return minute >= period.min && minute <= period.max;
        });

        const firstCount = periodEvents.filter(event => getTeamIndex(event) === 0).length;
        const secondCount = periodEvents.filter(event => getTeamIndex(event) === 1).length;
        const unknownCount = periodEvents.length - firstCount - secondCount;
        const total = periodEvents.length;

        return (
          <View key={period.label} style={{ paddingVertical: 12, paddingHorizontal: 10, marginBottom: 9, backgroundColor: '#111A15', borderRadius: 12, borderWidth: 1, borderColor: '#294735' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{period.label} دقيقة</Text>
              <Text style={{ color: MUTED, fontSize: 11 }}>{total} حدث</Text>
            </View>

            <View style={{ flexDirection: 'row', height: 12, borderRadius: 8, overflow: 'hidden', backgroundColor: '#26382B' }}>
              <View style={{ width: total ? (firstCount / total * 100) + '%' : '0%', backgroundColor: GREEN }} />
              <View style={{ width: total ? (secondCount / total * 100) + '%' : '0%', backgroundColor: '#668B70' }} />
              <View style={{ width: total ? (unknownCount / total * 100) + '%' : '0%', backgroundColor: '#A0A0A0' }} />
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
              <Text style={{ color: GREEN, fontSize: 11 }}>{firstTeam.name || 'الفريق الأول'}: {firstCount}</Text>
              <Text style={{ color: '#A0A0A0', fontSize: 11 }}>غير محدد: {unknownCount}</Text>
              <Text style={{ color: '#9DBCA4', fontSize: 11 }}>{secondTeam.name || 'الفريق الثاني'}: {secondCount}</Text>
            </View>

            {total > 0 ? (
              <Text style={{ color: '#FFFFFF', textAlign: 'center', marginTop: 7, fontSize: 13 }}>
                {periodEvents.map((event, index) =>
                  getSymbol(event) + ' ' + event.time.elapsed + (event.time.extra ? '+' + event.time.extra : '') + "'"
                ).join('   ')}
              </Text>
            ) : null}
          </View>
        );
      }) : (
        <Text style={{ color: MUTED, textAlign: 'center' }}>
          لا توجد أحداث مسجلة لعرضها في الرسم البياني حتى الآن.
        </Text>
      )}
      </>
      ) : null}
    </View>
  );
})()}


  <TouchableOpacity
    onPress={() => setOpenedMatchSections(prev => ({ ...prev, events: !prev.events }))}
    style={{ backgroundColor: '#203D2A', borderRadius: 10, padding: 12, alignItems: 'center', marginBottom: 12 }}
  >
    <Text style={{ color: GREEN, fontWeight: '900', fontSize: 15 }}>⚽ أحداث المباراة</Text>
    <Text style={{ color: '#FFFFFF', fontSize: 12, marginTop: 5 }}>
      {openedMatchSections.events ? 'إخفاء الأحداث ▲' : 'عرض الأحداث ▼'}
    </Text>
  </TouchableOpacity>
  {openedMatchSections.events ? (
    <>
<View style={{ backgroundColor: '#17231B', borderRadius: 16, padding: 16, marginTop: 14, marginBottom: 10, borderWidth: 1, borderColor: '#294735' }}>
  <Text style={{ color: GREEN, fontSize: 19, fontWeight: '900', textAlign: 'center', marginBottom: 16, letterSpacing: 0.4 }}>أحداث المباراة</Text>
  {matchEvents.length > 0 ? matchEvents.map((event, index) => {
    const type = String(event.type || '');
    const detail = String(event.detail || '');
    const symbol = /goal/i.test(type) ? '⚽' : /card/i.test(type) ? (/red/i.test(detail) ? '🟥' : '🟨') : /subst/i.test(type) ? '🔄' : '•';
    return (
      <View key={index} style={{ paddingVertical: 12, paddingHorizontal: 10, marginBottom: 8, backgroundColor: '#111A15', borderRadius: 12, borderWidth: 1, borderColor: '#294735' }}>
        <Text style={{ color: GREEN, fontWeight: '900', textAlign: 'center', fontSize: 14 }}>{event.time?.elapsed ?? '--'}' {symbol} {type} {detail}</Text>
        <Text style={{ color: '#FFFFFF', textAlign: 'center', marginTop: 4 }}>{event.team?.name || ''}</Text>
        <Text style={{ color: MUTED, textAlign: 'center', marginTop: 3 }}>{event.player?.name || ''}{event.assist?.name ? ' ← ' + event.assist.name : ''}</Text>
      </View>
    );
  }) : <Text style={{ color: MUTED, textAlign: 'center' }}>لا توجد أحداث مسجلة لهذه المباراة حتى الآن.</Text>}
      </View>
    </>
  ) : null}

<TouchableOpacity
              onPress={() => setSelectedMatch(null)}
              style={{ backgroundColor: '#25352A', borderRadius: 10, padding: 13, alignItems: 'center', marginTop: 22 }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>← العودة إلى المباريات</Text>
            </TouchableOpacity>

            {selectedMatch.streamVerified === true &&
            typeof selectedMatch.streamUrl === 'string' &&
            /^https?:\/\//i.test(selectedMatch.streamUrl) ? (
              <TouchableOpacity
                onPress={() => openMatchInsideApp(selectedMatch.streamUrl)}
                style={{ backgroundColor: '#153D27', borderRadius: 10, padding: 13, alignItems: 'center', marginTop: 10 }}
              >
                <Text style={{ color: GREEN, fontWeight: '900' }}>▶ مشاهدة البث الرسمي</Text>
              </TouchableOpacity>
            ) : (
              <Text style={{ color: MUTED, fontSize: 11, textAlign: 'center', marginTop: 12 }}>
                لا يتوفر بث رسمي حالياً
              </Text>
            )}
                  </>
        ) : tab === 'الرئيسية' ? (
          <Home />
        ) : tab === 'البث المباشر' ? (
          <BroadcastPage />
        ) : tab === 'المباريات' ? (
          <MatchesPage />
        ) : tab === 'المفضلة' ? (
          <FavoritesPage />
        ) : tab === 'شرارة AI' ? (
          <ShararaAIPage shararaAIMessages={shararaAIMessages} shararaAIMessage={shararaAIMessage} setShararaAIMessage={setShararaAIMessage} shararaAILoading={shararaAILoading} onSend={sendShararaAIMessage} />
        ) : tab === 'أخبار شرارة' ? (
          <ShararaNewsPage
            articles={newsArticles}
            loading={newsLoading}
            error={newsError}
            onRefresh={() => loadShararaNews(true)}
          />
        ) : tab === 'VAR الذكي' ? (
          <VARPage matches={matches} varMedia={varMedia} setVarMedia={setVarMedia} varCase={varCase} setVarCase={setVarCase} varSelectedMatch={varSelectedMatch} setVarSelectedMatch={setVarSelectedMatch} varAnalyzing={varAnalyzing} setVarAnalyzing={setVarAnalyzing} />
        ) : tab === 'توقعات شرارة' ? (
          <PredictionsPage matches={matches} apiUrl={STATS_API_URL} matchesApiUrl={MATCHES_API_URL} />
        ) : (
          <OtherPage tab={tab} apiUrl={AFCON_API_URL} language={language} setLanguage={setLanguage} soundEnabled={soundEnabled} setSoundEnabled={setSoundEnabled} pushStatus={pushStatus} />
        )}

        <Text style={styles.footer}>
          CHARARA SPORT DZ © 2026
        </Text>
      </ScrollView>

      {/* CHARARA_PLAYER_PROFILE_MODAL */}
      <Modal
        visible={!!selectedPlayer}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSelectedPlayer(null)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.82)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 18,
        }}>
          <View style={{
            width: '100%',
            maxWidth: 430,
            maxHeight: '88%',
            backgroundColor: '#101A16',
            borderRadius: 22,
            borderWidth: 1,
            borderColor: '#245B42',
            padding: 18,
          }}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                onPress={() => setSelectedPlayer(null)}
                style={{
                  alignSelf: 'flex-end',
                  backgroundColor: '#263B31',
                  borderRadius: 20,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  marginBottom: 12,
                }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 15 }}>
                  ✕ إغلاق
                </Text>
              </TouchableOpacity>

              <View style={{ alignItems: 'center', marginBottom: 18 }}>
                {selectedPlayer?.photo ? (
                  <Image
                    source={{ uri: selectedPlayer.photo }}
                    style={{
                      width: 105,
                      height: 105,
                      borderRadius: 53,
                      borderWidth: 3,
                      borderColor: GREEN,
                      backgroundColor: '#263B31',
                    }}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={{
                    width: 105,
                    height: 105,
                    borderRadius: 53,
                    backgroundColor: '#263B31',
                    borderWidth: 3,
                    borderColor: GREEN,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}>
                    <Text style={{ color: GREEN, fontSize: 38, fontWeight: '900' }}>
                      {selectedPlayer?.number ?? '⚽'}
                    </Text>
                  </View>
                )}

                <Text style={{
                  color: '#FFFFFF',
                  fontSize: 21,
                  fontWeight: '900',
                  textAlign: 'center',
                  marginTop: 12,
                }}>
                  {selectedPlayer?.name || 'لاعب'}
                </Text>

                <Text style={{
                  color: '#A7C5B4',
                  fontSize: 14,
                  fontWeight: '700',
                  marginTop: 5,
                }}>
                  {selectedPlayer?.teamName || 'الفريق'}
                </Text>

                <Text style={{
                  color: GREEN,
                  fontSize: 14,
                  fontWeight: '800',
                  marginTop: 7,
                }}>
                  رقم القميص: {selectedPlayer?.number ?? '--'}  •  المركز: {selectedPlayer?.pos || '--'}
                </Text>

                <View style={{
                  backgroundColor: '#173D2B',
                  borderRadius: 14,
                  paddingHorizontal: 24,
                  paddingVertical: 10,
                  marginTop: 12,
                }}>
                  <Text style={{ color: '#B7D9C5', fontSize: 12, textAlign: 'center' }}>
                    تقييم اللاعب
                  </Text>
                  <Text style={{
                    color: selectedPlayer?.rating == null
                      ? '#FFFFFF'
                      : Number(selectedPlayer.rating) >= 8
                        ? '#FFD700'
                        : Number(selectedPlayer.rating) >= 7
                          ? '#00E676'
                          : '#CFD8DC',
                    fontSize: 27,
                    fontWeight: '900',
                    textAlign: 'center',
                  }}>
                    {selectedPlayer?.rating != null
                      ? Number(selectedPlayer.rating).toFixed(1) + ' / 10'
                      : '-- / 10'}
                  </Text>
                </View>
              </View>

              <View style={{
                backgroundColor: '#111A15',
                borderRadius: 12,
                padding: 12,
                marginTop: 10,
                marginBottom: 14,
                borderWidth: 1,
                borderColor: '#286B48',
              }}>
                <View style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 9,
                }}>
                  <Text style={{ color: '#B7D9C5', fontSize: 12 }}>
                    مستوى أداء اللاعب
                  </Text>
                  <Text style={{
                    color: selectedPlayer?.rating == null
                      ? '#CFD8DC'
                      : Number(selectedPlayer.rating) >= 8
                        ? '#FFD700'
                        : Number(selectedPlayer.rating) >= 7
                          ? '#00E676'
                          : Number(selectedPlayer.rating) >= 6
                            ? '#FFB74D'
                            : '#CFD8DC',
                    fontSize: 12,
                    fontWeight: '900',
                  }}>
                    {selectedPlayer?.rating == null
                      ? 'لا يتوفر تقييم'
                      : Number(selectedPlayer.rating) >= 8
                        ? 'ممتاز'
                        : Number(selectedPlayer.rating) >= 7
                          ? 'جيد جداً'
                          : Number(selectedPlayer.rating) >= 6
                            ? 'متوسط'
                            : 'يحتاج إلى تحسين'}
                  </Text>
                </View>
                <View style={{
                  height: 9,
                  backgroundColor: '#26352D',
                  borderRadius: 10,
                  overflow: 'hidden',
                }}>
                  <View style={{
                    height: '100%',
                    width: selectedPlayer?.rating != null
                      ? Math.max(0, Math.min(100, Number(selectedPlayer.rating) * 10)) + '%'
                      : '0%',
                    backgroundColor: selectedPlayer?.rating == null
                      ? '#789889'
                      : Number(selectedPlayer.rating) >= 8
                        ? '#FFD700'
                        : Number(selectedPlayer.rating) >= 7
                          ? '#00E676'
                          : Number(selectedPlayer.rating) >= 6
                            ? '#FFB74D'
                            : '#CFD8DC',
                    borderRadius: 10,
                  }} />
                </View>
              </View>

              <Text style={{
                color: GREEN,
                fontSize: 16,
                fontWeight: '900',
                textAlign: 'right',
                marginBottom: 12,
              }}>
                إحصائيات اللاعب
              </Text>

              <View style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
              }}>
                {[
                  ['الأهداف', selectedPlayer?.stats?.goals],
                  ['التمريرات الحاسمة', selectedPlayer?.stats?.assists],
                  ['التسديدات', selectedPlayer?.stats?.shots],
                  ['على المرمى', selectedPlayer?.stats?.shotsOnTarget],
                  ['التمريرات', selectedPlayer?.stats?.passes],
                  ['دقة التمرير', selectedPlayer?.stats?.passAccuracy != null
                    ? selectedPlayer.stats.passAccuracy + '%'
                    : null],
                  ['التدخلات', selectedPlayer?.stats?.tackles],
                  ['بطاقات صفراء', selectedPlayer?.stats?.yellowCards],
                  ['بطاقات حمراء', selectedPlayer?.stats?.redCards],
                  ['الدقائق', selectedPlayer?.minutesPlayed],
                ].map((item, index) => (
                  <View
                    key={index}
                    style={{
                      width: '48%',
                      backgroundColor: '#1A2B23',
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 9,
                      borderWidth: 1,
                      borderColor: '#294638',
                    }}
                  >
                    <Text style={{
                      color: '#A7C5B4',
                      fontSize: 12,
                      textAlign: 'center',
                      marginBottom: 6,
                    }}>
                      {item[0]}
                    </Text>
                    <Text style={{
                      color: index === 0
                        ? '#FFD700'
                        : index === 1
                          ? '#00E676'
                          : index === 2
                            ? '#64D8FF'
                            : '#FFFFFF',
                      fontSize: 19,
                      fontWeight: '900',
                      textAlign: 'center',
                    }}>
                      {item[1] != null ? String(item[1]) : '--'}
                    </Text>
                    {index === 5 && selectedPlayer?.stats?.passAccuracy != null ? (
                      <View style={{
                        height: 6,
                        backgroundColor: '#34483D',
                        borderRadius: 5,
                        marginTop: 9,
                        overflow: 'hidden',
                      }}>
                        <View style={{
                          height: 6,
                          width: Math.max(0, Math.min(100, Number(selectedPlayer.stats.passAccuracy) || 0)) + '%',
                          backgroundColor: '#00E676',
                          borderRadius: 5,
                        }} />
                      </View>
                    ) : null}
                    {index === 9 && selectedPlayer?.minutesPlayed != null ? (
                      <View style={{
                        height: 6,
                        backgroundColor: '#34483D',
                        borderRadius: 5,
                        marginTop: 9,
                        overflow: 'hidden',
                      }}>
                        <View style={{
                          height: 6,
                          width: Math.max(0, Math.min(100, Number(selectedPlayer.minutesPlayed) / 90 * 100)) + '%',
                          backgroundColor: '#64D8FF',
                          borderRadius: 5,
                        }} />
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>

              <View style={{
                backgroundColor: '#111A15',
                borderRadius: 13,
                padding: 12,
                marginTop: 12,
                marginBottom: 12,
                borderWidth: 1,
                borderColor: '#31523D',
              }}>
                <Text style={{
                  color: GREEN,
                  fontSize: 15,
                  fontWeight: '900',
                  textAlign: 'right',
                  marginBottom: 12,
                }}>⏱️ أحداث اللاعب حسب الشوط</Text>

                {[
                  { label: 'الشوط الأول', min: 1, max: 45, color: '#00E676' },
                  { label: 'الشوط الثاني', min: 46, max: 90, color: '#64D8FF' },
                ].map((period, periodIndex) => {
                  const playerId = String(selectedPlayer?.id ?? '');

                  const playerEvents = matchEvents.filter(event => {
                    const minute = Number(event.time?.elapsed);
                    const involved =
                      playerId !== '' &&
                      (
                        String(event.player?.id ?? '') === playerId ||
                        String(event.assist?.id ?? '') === playerId
                      );

                    return involved &&
                      Number.isFinite(minute) &&
                      minute >= period.min &&
                      minute <= period.max;
                  });

                  return (
                    <View key={period.label} style={{
                      backgroundColor: '#1A2B23',
                      borderRadius: 10,
                      padding: 10,
                      marginBottom: periodIndex === 0 ? 10 : 0,
                    }}>
                      <Text style={{
                        color: period.color,
                        fontSize: 13,
                        fontWeight: '900',
                        textAlign: 'right',
                        marginBottom: 8,
                      }}>{period.label}</Text>

                      {playerEvents.length > 0 ? playerEvents.map((event, index) => {
                        const type = String(event.type || '');
                        const detail = String(event.detail || '');
                        const eventPlayerId = String(event.player?.id ?? '');
                        const assistId = String(event.assist?.id ?? '');

                        let eventIcon = '•';
                        let eventLabel = detail || type || 'حدث';

                        if (/goal/i.test(type)) {
                          if (assistId === playerId && eventPlayerId !== playerId) {
                            eventIcon = '🅰️';
                            eventLabel = 'صناعة هدف';
                          } else {
                            eventIcon = '⚽';
                            eventLabel = /own goal/i.test(detail)
                              ? 'هدف عكسي'
                              : /penalty/i.test(detail)
                                ? 'هدف من ركلة جزاء'
                                : 'تسجيل هدف';
                          }
                        } else if (/card/i.test(type)) {
                          eventIcon = /red/i.test(detail) ? '🟥' : '🟨';
                          eventLabel = /red/i.test(detail)
                            ? 'بطاقة حمراء'
                            : 'بطاقة صفراء';
                        } else if (/subst/i.test(type)) {
                          if (assistId === playerId) {
                            eventIcon = '🟢';
                            eventLabel = 'دخول إلى الملعب';
                          } else {
                            eventIcon = '🔄';
                            eventLabel = 'خروج من الملعب';
                          }
                        }

                        return (
                          <View key={index} style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            paddingVertical: 9,
                            borderBottomWidth: index === playerEvents.length - 1 ? 0 : 1,
                            borderBottomColor: '#34483D',
                          }}>
                            <View style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              flex: 1,
                            }}>
                              <Text style={{ fontSize: 17, marginLeft: 8 }}>
                                {eventIcon}
                              </Text>
                              <Text style={{
                                color: '#FFFFFF',
                                fontSize: 12,
                                fontWeight: '700',
                                flex: 1,
                                textAlign: 'right',
                              }}>{eventLabel}</Text>
                            </View>
                            <Text style={{
                              color: period.color,
                              fontSize: 12,
                              fontWeight: '900',
                              marginLeft: 10,
                            }}>
                              {event.time?.elapsed ?? '--'}'{event.time?.extra ? '+' + event.time.extra : ''}
                            </Text>
                          </View>
                        );
                      }) : (
                        <Text style={{
                          color: '#91A398',
                          fontSize: 11,
                          textAlign: 'center',
                          paddingVertical: 5,
                        }}>لا توجد أحداث مسجلة لهذا اللاعب في هذا الشوط</Text>
                      )}
                    </View>
                  );
                })}
              </View>

              <View style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginTop: 8,
                marginBottom: 10,
              }}>
                <View style={{
                  width: '48%',
                  backgroundColor: '#173D2B',
                  borderRadius: 13,
                  padding: 11,
                  borderWidth: 1,
                  borderColor: '#286B48',
                }}>
                  <Text style={{
                    color: '#00E676',
                    fontSize: 14,
                    fontWeight: '900',
                    textAlign: 'center',
                    marginBottom: 10,
                  }}>⚽ المساهمة الهجومية</Text>
                  {[
                    ['الأهداف', selectedPlayer?.stats?.goals],
                    ['التمريرات الحاسمة', selectedPlayer?.stats?.assists],
                    ['التسديدات', selectedPlayer?.stats?.shots],
                    ['على المرمى', selectedPlayer?.stats?.shotsOnTarget],
                  ].map((item, index) => (
                    <View key={index} style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginBottom: 7,
                    }}>
                      <Text style={{ color: '#B7D9C5', fontSize: 11 }}>{item[0]}</Text>
                      <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>
                        {item[1] != null ? String(item[1]) : '--'}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={{
                  width: '48%',
                  backgroundColor: '#172B35',
                  borderRadius: 13,
                  padding: 11,
                  borderWidth: 1,
                  borderColor: '#31596B',
                }}>
                  <Text style={{
                    color: '#64D8FF',
                    fontSize: 14,
                    fontWeight: '900',
                    textAlign: 'center',
                    marginBottom: 10,
                  }}>🛡️ الأداء الدفاعي</Text>
                  {[
                    ['التدخلات', selectedPlayer?.stats?.tackles],
                    ['بطاقات صفراء', selectedPlayer?.stats?.yellowCards],
                    ['بطاقات حمراء', selectedPlayer?.stats?.redCards],
                  ].map((item, index) => (
                    <View key={index} style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginBottom: 9,
                    }}>
                      <Text style={{ color: '#B7D9E5', fontSize: 11 }}>{item[0]}</Text>
                      <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>
                        {item[1] != null ? String(item[1]) : '--'}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <Text style={{
                color: '#789889',
                fontSize: 11,
                textAlign: 'center',
                marginTop: 8,
                marginBottom: 8,
              }}>
                الإحصائيات المعروضة حسب البيانات المتاحة للمباراة
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>


      <View style={{ minHeight: 58, alignItems: 'center', justifyContent: 'center', backgroundColor: BG }}>
        <BannerAd
          unitId={TestIds.BANNER}
          size={BannerAdSize.BANNER}
          requestOptions={{ requestNonPersonalizedAdsOnly: true }}
          onAdFailedToLoad={error => console.log('AdMob banner error:', error.message)}
        />
      </View>

      <View style={styles.bottomNav}>
        {tabs.map((item, index) => {
          const icons = ["⌂", "⚽", "⚡", "📰", "🎥", "📊", "★", "📺", "🏆", "♙"];
          const active = tab === item;
          const labels = [
            "الرئيسية",
            "المباريات",
            "شرارة AI",
            "الأخبار",
            "VAR",
            "التوقعات",
            "المفضلة",
            "البث",
            "البطولات",
            "حسابي",
          ];

          return (
            <TouchableOpacity
              key={item}
              style={[
                styles.navItem,
                active && {
                  backgroundColor: '#10251A',
                  borderRadius: 12,
                  marginHorizontal: 2,
                },
              ]}
              onPress={() => setTab(item)}
            >
              <Text
                style={[
                  styles.navIcon,
                  active && { color: GREEN },
                ]}
              >
                {icons[index]}
              </Text>
              <Text
                style={[
                  styles.navText,
                  active && { color: GREEN },
                ]}
              >
                {labels[index]}
              </Text>
              {active && <View style={styles.navDot} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: BG,
  },
  header: {
    height: 82,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#090E0B',
    borderBottomWidth: 1,
    borderBottomColor: '#183A27',
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: 1,
  },
  subtitle: {
    color: MUTED,
    fontSize: 11,
    marginTop: 4,
  },
  logo: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: '#153322',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: GREEN,
  },
  logoText: {
    fontSize: 25,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 17,
    paddingBottom: 25,
  },
  hero: {
    backgroundColor: '#10251A',
    borderRadius: 26,
    padding: 24,
    marginBottom: 27,
    borderWidth: 1,
    borderColor: '#267A46',
    shadowColor: '#00E676',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 5,
  },
  heroSmall: {
    color: GREEN,
    fontSize: 12,
    marginBottom: 12,
    textAlign: 'right',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: '900',
    textAlign: 'right',
    lineHeight: 39,
  },
  heroDesc: {
    color: '#B2C5B8',
    fontSize: 13,
    textAlign: 'right',
    marginTop: 12,
    lineHeight: 23,
  },
  heroButton: {
    backgroundColor: GREEN,
    borderRadius: 12,
    padding: 13,
    alignSelf: 'flex-end',
    marginTop: 20,
  },
  heroButtonText: {
    color: BG,
    fontWeight: '900',
    fontSize: 13,
  },
  sectionHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '900',
  },
  action: {
    color: GREEN,
    fontSize: 12,
  },
  categories: {
    flexDirection: 'row-reverse',
    marginBottom: 15,
    gap: 9,
  },
  category: {
    backgroundColor: '#111A15',
    paddingVertical: 11,
    paddingHorizontal: 19,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#294535',
  },
  categoryActive: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  categoryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#101812',
    borderRadius: 22,
    padding: 25,
    alignItems: 'center',
    marginBottom: 28,
    borderWidth: 1,
    borderColor: '#294535',
  },
  emptyIcon: {
    fontSize: 37,
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyDesc: {
    color: MUTED,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 9,
  },
  leagues: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 11,
    marginBottom: 25,
  },
  league: {
    width: '48.5%',
    minHeight: 112,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111A15',
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#294535',
  },
  leagueIcon: {
    fontSize: 27,
    marginBottom: 8,
  },
  leagueName: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  arrow: {
    color: GREEN,
    fontSize: 25,
  },
  adBox: {
    backgroundColor: '#101712',
    borderRadius: 15,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#45634E',
    padding: 20,
    alignItems: 'center',
  },
  adLabel: {
    color: GREEN,
    fontWeight: '800',
    fontSize: 13,
  },
  adText: {
    color: MUTED,
    fontSize: 11,
    marginTop: 7,
  },
  playerCard: {
    backgroundColor: '#101812',
    borderRadius: 22,
    padding: 15,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#267A46',
  },
  playerScreen: {
    height: 190,
    backgroundColor: '#020403',
    borderRadius: 13,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoView: {
    width: '100%',
    height: '100%',
  },
  playerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    width: '100%',
    height: '100%',
  },
  playerIcon: {
    color: GREEN,
    fontSize: 34,
    marginBottom: 8,
  },
  playerMessage: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  playerHint: {
    color: '#B2C5B8',
    fontSize: 11,
    marginTop: 7,
  },
  playerControls: {
    flexDirection: 'row-reverse',
    gap: 10,
    marginTop: 12,
  },
  playerButton: {
    flex: 1,
    backgroundColor: '#153D27',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: GREEN,
  },
  playerButtonText: {
    color: GREEN,
    fontSize: 12,
    fontWeight: '900',
  },
  playerFootnote: {
    color: MUTED,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 10,
  },

  broadcastHero: {
    backgroundColor: '#0B2114',
    borderRadius: 27,
    padding: 25,
    alignItems: 'center',
    marginBottom: 22,
    borderWidth: 1.5,
    borderColor: '#27834A',
  },
  broadcastHeroIcon: {
    fontSize: 54,
    marginBottom: 14,
  },
  broadcastHeroTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
  },
  broadcastHeroDesc: {
    color: '#B2C5B8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 23,
    marginTop: 12,
  },
  officialBadge: {
    backgroundColor: '#153D27',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginTop: 17,
  },
  officialBadgeText: {
    color: GREEN,
    fontSize: 12,
    fontWeight: '800',
  },
  platformCard: {
    backgroundColor: '#101D15',
    borderRadius: 21,
    padding: 19,
    marginBottom: 15,
    borderWidth: 1.3,
    borderColor: '#28583A',
  },
  platformTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  platformIcon: {
    fontSize: 35,
    marginLeft: 14,
  },
  platformInfo: {
    flex: 1,
  },
  platformName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'right',
  },
  platformDescription: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 21,
    textAlign: 'right',
    marginTop: 7,
  },
  watchButton: {
    backgroundColor: '#00D66F',
    borderRadius: 14,
    padding: 15,
    alignItems: 'center',
    marginTop: 18,
  },
  watchButtonText: {
    color: BG,
    fontSize: 13,
    fontWeight: '900',
  },
  channelIntro: {
    backgroundColor: '#10271A',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#205735',
    padding: 16,
    marginBottom: 13,
  },
  channelIntroTitle: {
    color: GREEN,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'right',
  },
  channelIntroText: {
    color: '#B2C5B8',
    fontSize: 12,
    lineHeight: 21,
    textAlign: 'right',
    marginTop: 8,
  },
  channelCard: {
    backgroundColor: '#101C14',
    borderRadius: 19,
    borderWidth: 1.2,
    borderColor: '#285238',
    padding: 17,
    marginBottom: 13,
  },
  channelInfo: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  channelIcon: {
    fontSize: 29,
    marginLeft: 13,
  },
  channelText: {
    flex: 1,
  },
  channelName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'right',
  },
  channelSubtitle: {
    color: MUTED,
    fontSize: 11,
    textAlign: 'right',
    marginTop: 4,
  },
  channelStatus: {
    color: GREEN,
    fontSize: 10,
    textAlign: 'right',
    marginTop: 6,
  },
  channelButton: {
    backgroundColor: '#00D66F',
    borderRadius: 13,
    padding: 14,
    alignItems: 'center',
    marginTop: 15,
  },
  channelButtonText: {
    color: BG,
    fontSize: 12,
    fontWeight: '900',
  },
  noticeCard: {
    backgroundColor: '#211B0D',
    borderRadius: 18,
    borderWidth: 1.3,
    borderColor: '#80602A',
    padding: 18,
    marginTop: 12,
    marginBottom: 20,
  },
  noticeTitle: {
    color: '#FFD166',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'right',
  },
  noticeText: {
    color: '#D5C7A6',
    fontSize: 12,
    lineHeight: 22,
    textAlign: 'right',
    marginTop: 9,
  },
  broadcastBanner: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: PANEL,
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#205735',
    marginBottom: 27,
  },
  broadcastBannerIcon: {
    fontSize: 30,
    marginLeft: 13,
  },
  broadcastBannerInfo: {
    flex: 1,
  },
  broadcastBannerTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'right',
  },
  broadcastBannerDesc: {
    color: MUTED,
    fontSize: 11,
    textAlign: 'right',
    marginTop: 5,
  },
  bottomNav: {
    height: 80,
    backgroundColor: '#0B110D',
    borderTopWidth: 1,
    borderTopColor: '#245235',
    flexDirection: 'row-reverse',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: 4,
    paddingTop: 5,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
    flex: 1,
    minHeight: 60,
  },
  navIcon: {
    fontSize: 22,
    color: MUTED,
  },
  navText: {
    fontSize: 9,
    color: MUTED,
    marginTop: 4,
    fontWeight: '700',
    textAlign: 'center',
  },
  navDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: GREEN,
    marginTop: 3,
  },
  pageCard: {
    backgroundColor: PANEL,
    borderRadius: 22,
    padding: 28,
    alignItems: 'center',
    marginTop: 45,
    borderWidth: 1,
    borderColor: '#253B2D',
  },
  pageIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  pageTitle: {
    color: GREEN,
    fontSize: 23,
    fontWeight: '900',
  },
  pageDesc: {
    color: '#B0C0B5',
    textAlign: 'center',
    lineHeight: 24,
    fontSize: 13,
    marginTop: 14,
  },
  coming: {
    color: GREEN,
    marginTop: 20,
    fontWeight: '800',
  },
  footer: {
    color: '#526258',
    textAlign: 'center',
    fontSize: 10,
    marginTop: 30,
  },
});

