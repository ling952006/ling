const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// 現代都會上班族情境詞庫（四縣腔 / 海陸腔）
const LESSONS = [
  {
    id: 'office-drink',
    station: '第一站・辦公室下午茶',
    title: '點手搖飲：微糖微冰與珍珠',
    minutes: 3,
    items: [
      {
        id: 'q1',
        mandarin: '我要一杯大杯烏龍綠，微糖微冰。',
        sixien: {
          hanzi: '恩愛一杯大杯烏龍綠，細糖細冰。',
          pinyin: 'ngai oi yit pet thai pet vu-liung-liuk, se tong se pin.'
        },
        hailu: {
          hanzi: '恩愛一杯大杯烏龍綠，細糖細冰。',
          pinyin: 'ngai oi id bed tai bed vu liung liug, se tong se bin.'
        }
      },
      {
        id: 'q2',
        mandarin: '今天下午三點有團購嗎？',
        sixien: {
          hanzi: '今晡日下午三點有團購無？',
          pinyin: 'kim-pu-ngit ha-vu sam tiam yu thon-keu mo?'
        },
        hailu: {
          hanzi: '今晡日下午三點有團購無？',
          pinyin: 'gim bu ngid ha vu sam diam iu ton geu mo?'
        }
      }
    ]
  },
  {
    id: 'tech-work',
    station: '第二站・科技職場日常',
    title: '專案進度、開會與準時下班',
    minutes: 4,
    items: [
      {
        id: 'q3',
        mandarin: '這個專案今天一定要上線嗎？',
        sixien: {
          hanzi: '這隻專案今晡日定著愛上線無？',
          pinyin: 'lia chak chon-on kim-pu-ngit thin-chok oi song-sien mo?'
        },
        hailu: {
          hanzi: '這隻專案今晡日定著愛上線無？',
          pinyin: 'lia jag zon on gim bu ngid din zhog oi song sien mo?'
        }
      },
      {
        id: 'q4',
        mandarin: '下班我們去搭捷運轉板南線。',
        sixien: {
          hanzi: '放工恩等去搭捷運轉板南線。',
          pinyin: 'pun-kung ngai-ten hi tap chhiap-yun chon pan-nam-sien.'
        },
        hailu: {
          hanzi: '放工恩等去搭捷運轉板南線。',
          pinyin: 'bun gung ngai den hi dab ciab iun zon ban nam sien.'
        }
      }
    ]
  }
];

// 記憶體暫存（MVP 階段免接外部資料庫即可運作；重啟後會重置）
const userState = {
  streakDays: 3,
  completedLessons: [],
  cards: ['板南線微糖去冰卡']
};

const communityPosts = [
  {
    id: 1,
    author: '信義區客家工程師',
    dialect: '四縣腔',
    topic: '今天在辦公室最想說的一句話',
    content: '今晡日又愛準時放工，毋想愛加班！（今天又要準時下班，不想加班！）',
    claps: 12
  },
  {
    id: 2,
    author: '大安區手搖控',
    dialect: '海陸腔',
    topic: '都會生活客語分享',
    content: '搭捷運聽到客語廣播个時節，心肚感覺幾好笑又親切。',
    claps: 8
  }
];

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'hakkago-mvp' });
});

app.get('/api/state', (req, res) => {
  res.json({ lessons: LESSONS, user: userState, posts: communityPosts });
});

// 模擬 AI 語音跟讀評分（後續可替換為客委會 STT 或 Whisper API）
app.post('/api/evaluate', (req, res) => {
  const { targetText } = req.body || {};
  if (!targetText) {
    return res.status(400).json({ error: '缺少目標句子 targetText' });
  }
  const score = Math.floor(Math.random() * 23) + 76; // 76 ~ 98 分，維持低門檻鼓勵
  const passed = score >= 75;
  res.json({
    score,
    passed,
    feedback: passed
      ? '發音很自然！在辦公室或搭捷運時敢開口就是最大的進步。'
      : '聲調還可以再放慢一點，按「慢速聆聽」再試一次看看。'
  });
});

// 完成關卡打卡並解鎖都會卡牌
app.post('/api/complete-lesson', (req, res) => {
  const { lessonId } = req.body || {};
  const pool = [
    '台北都會客語先鋒卡',
    '準時下班不加班卡',
    '四縣海陸雙聲道卡',
    '捷運通勤微學習卡'
  ];
  if (lessonId && !userState.completedLessons.includes(lessonId)) {
    userState.completedLessons.push(lessonId);
    userState.streakDays += 1;
  }
  const unlocked = pool[Math.floor(Math.random() * pool.length)];
  if (!userState.cards.includes(unlocked)) {
    userState.cards.push(unlocked);
  }
  res.json({ user: userState, unlockedCard: unlocked });
});

// 發布匿名職場樹洞貼文
app.post('/api/posts', (req, res) => {
  const { author, dialect, topic, content } = req.body || {};
  if (!content || !content.trim()) {
    return res.status(400).json({ error: '請輸入內容' });
  }
  const newPost = {
    id: Date.now(),
    author: (author && author.trim()) || '台北匿名客家人',
    dialect: dialect || '四縣腔',
    topic: topic || '都會客家日常',
    content: content.trim(),
    claps: 1
  };
  communityPosts.unshift(newPost);
  res.status(201).json({ post: newPost, posts: communityPosts });
});

// 按讚（拍拍手打氣）
app.post('/api/posts/:id/clap', (req, res) => {
  const id = Number(req.params.id);
  const target = communityPosts.find((p) => p.id === id);
  if (!target) {
    return res.status(404).json({ error: '找不到該則貼文' });
  }
  target.claps += 1;
  res.json({ post: target });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`HakkaGo MVP running on port ${PORT}`);
});
