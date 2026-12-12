import type {
  BuilderGroupDto,
  BuilderRegionCatalogDto,
  BuilderRegionId,
  BuilderSubsidiaryDto,
  BuilderTier,
} from '../types/dto.js';

interface BuilderCoreDef {
  readonly id: string;
  readonly name: string;
  readonly stockCode?: string;
  readonly parentKeywords: readonly string[];
  readonly subsidiaries: readonly BuilderSubsidiaryDto[];
}

// Shared developer identity definitions (keywords, stock codes, subsidiaries) to avoid duplication across regions.
const CORE_BUILDERS: Readonly<Record<string, BuilderCoreDef>> = {
  // National & Greater Taipei
  yuanli: {
    id: 'yuanli',
    name: '元利建設',
    parentKeywords: ['元利', '元利建設', '和平大苑', '信義聯勤'],
    subsidiaries: [],
  },
  continental: {
    id: 'continental',
    name: '大陸建設',
    stockCode: '3703',
    parentKeywords: ['大陸建設', '琢白', '寶格', '麗格', '豐蒔', '豐莚'],
    subsidiaries: [
      { name: '大陸工程', keywords: ['大陸工程'] },
      { name: '欣陸投控', keywords: ['欣陸'] },
    ],
  },
  jut: {
    id: 'jut',
    name: '忠泰建設',
    parentKeywords: ['忠泰', '忠泰建設', '老佛爺', '明日博'],
    subsidiaries: [{ name: '築內國際', keywords: ['築內'] }],
  },
  huaku: {
    id: 'huaku',
    name: '華固建設',
    stockCode: '2548',
    parentKeywords: ['華固', '華固建設'],
    subsidiaries: [{ name: '品興營造', keywords: ['品興營造'] }],
  },
  ruentex: {
    id: 'ruentex',
    name: '潤泰創新',
    stockCode: '9945',
    parentKeywords: ['潤泰', '潤泰創新', '潤泰建設'],
    subsidiaries: [
      { name: '潤弘精密', keywords: ['潤弘', '潤弘精密'] },
      { name: '潤泰營造', keywords: ['潤泰營造'] },
    ],
  },
  guomei: {
    id: 'guomei',
    name: '國美建設',
    parentKeywords: ['國美', '國美建設'],
    subsidiaries: [],
  },
  puyuan: {
    id: 'puyuan',
    name: '璞園建築團隊',
    parentKeywords: ['璞園', '璞園建築'],
    subsidiaries: [
      { name: '璞真建設', keywords: ['璞真', '璞真建設'] },
      { name: '璞永建設', keywords: ['璞永', '璞永建設'] },
      { name: '璞全建設', keywords: ['璞全'] },
    ],
  },
  cathay: {
    id: 'cathay',
    name: '國泰建設',
    stockCode: '2501',
    parentKeywords: [
      '國泰建設',
      '國泰禾',
      '國泰PLUS',
      '國泰美禾',
      '國泰府會園道',
      '國泰森林',
      '國泰層峰',
      '國泰雙橡園',
      '國泰',
    ],
    subsidiaries: [{ name: '三井工程', keywords: ['三井工程', '國泰三井'] }],
  },
  chonghong: {
    id: 'chonghong',
    name: '長虹建設',
    stockCode: '5534',
    parentKeywords: ['長虹', '長虹建設'],
    subsidiaries: [{ name: '宏林營造', keywords: ['宏林營造'] }],
  },
  kindom: {
    id: 'kindom',
    name: '冠德建設',
    stockCode: '2520',
    parentKeywords: ['冠德', '冠德建設'],
    subsidiaries: [{ name: '根基營造', keywords: ['根基營造'] }],
  },
  fubon: {
    id: 'fubon',
    name: '富邦建設',
    parentKeywords: ['富邦建設', '富邦藝庭', '富邦天空樹', '富邦新市政'],
    subsidiaries: [],
  },
  hungpoo: {
    id: 'hungpoo',
    name: '宏普建設',
    stockCode: '2536',
    parentKeywords: ['宏普', '宏普建設'],
    subsidiaries: [{ name: '川騰建設', keywords: ['川騰'] }],
  },
  hongsheng: {
    id: 'hongsheng',
    name: '宏盛建設',
    stockCode: '2534',
    parentKeywords: ['宏盛', '宏盛建設', '宏泰'],
    subsidiaries: [{ name: '助群營造', keywords: ['助群營造'] }],
  },
  sanhui: {
    id: 'sanhui',
    name: '三輝建設',
    parentKeywords: ['三輝', '三輝建設'],
    subsidiaries: [],
  },
  zhongyue: {
    id: 'zhongyue',
    name: '中悅機構',
    parentKeywords: ['中悅', '中悅機構'],
    subsidiaries: [
      { name: '捷寶建設', keywords: ['捷寶', '捷寶建設'] },
      { name: '悅萊建設', keywords: ['悅萊', '悅萊建設'] },
      { name: '八京建設', keywords: ['八京', '八京建設'] },
      { name: '中茂機構', keywords: ['中茂'] },
    ],
  },
  shinruenn: {
    id: 'shinruenn',
    name: '新潤興業',
    stockCode: '6186',
    parentKeywords: ['新潤', '新潤建設', '新潤興業'],
    subsidiaries: [{ name: '潤潤建設', keywords: ['潤潤'] }],
  },
  yeshin: {
    id: 'yeshin',
    name: '亞昕國際',
    stockCode: '5213',
    parentKeywords: ['亞昕', '亞昕國際', '亞昕建設'],
    subsidiaries: [{ name: '國原營造', keywords: ['國原營造'] }],
  },
  lixin: {
    id: 'lixin',
    name: '立信機構',
    parentKeywords: ['立信', '立信建設'],
    subsidiaries: [{ name: '立信工營造', keywords: ['立信工'] }],
  },
  jean: {
    id: 'jean',
    name: '新美齊',
    stockCode: '2442',
    parentKeywords: ['新美齊'],
    subsidiaries: [{ name: '京捷建設', keywords: ['京捷建設'] }],
  },
  huanghsiang: {
    id: 'huanghsiang',
    name: '皇翔建設',
    stockCode: '2545',
    parentKeywords: ['皇翔', '皇翔建設'],
    subsidiaries: [{ name: '北昌營造', keywords: ['北昌營造'] }],
  },
  farglory: {
    id: 'farglory',
    name: '遠雄建設',
    stockCode: '5522',
    parentKeywords: ['遠雄', '遠雄建設'],
    subsidiaries: [{ name: '遠雄營造', keywords: ['遠雄營造'] }],
  },
  daLi: {
    id: 'daLi',
    name: '達麗建設',
    stockCode: '6177',
    parentKeywords: ['達麗', '達麗建設'],
    subsidiaries: [{ name: '寶信營造', keywords: ['寶信營造'] }],
  },
  shining: {
    id: 'shining',
    name: '鄉林建設',
    stockCode: '5531',
    parentKeywords: ['鄉林', '鄉林建設', '涵碧'],
    subsidiaries: [],
  },

  // Taichung / Central Taiwan
  lianju: {
    id: 'lianju',
    name: '聯聚建設',
    parentKeywords: ['聯聚'],
    subsidiaries: [{ name: '理仁建設', keywords: ['理仁', '理仁建設'] }],
  },
  baohui: {
    id: 'baohui',
    name: '寶輝建設',
    parentKeywords: ['寶輝', '寶輝建設', '寶輝開發'],
    subsidiaries: [{ name: '寶輝國際開發', keywords: ['寶輝國際'] }],
  },
  longbao: {
    id: 'longbao',
    name: '龍寶建設',
    parentKeywords: ['龍寶', '龍寶建設', '臻邸'],
    subsidiaries: [],
  },
  shuangxiangyuan: {
    id: 'shuangxiangyuan',
    name: '雙橡園開發',
    parentKeywords: ['雙橡園', '雙橡園開發'],
    subsidiaries: [{ name: '深耕物業體系', keywords: ['雙橡園式'] }],
  },
  youju: {
    id: 'youju',
    name: '由鉅建設',
    parentKeywords: ['由鉅', '由鉅建設'],
    subsidiaries: [],
  },
  lufu: {
    id: 'lufu',
    name: '陸府建設',
    parentKeywords: ['陸府', '陸府建設'],
    subsidiaries: [],
  },
  huiyu: {
    id: 'huiyu',
    name: '惠宇建設',
    parentKeywords: ['惠宇', '惠宇建設'],
    subsidiaries: [
      { name: '惠昇建設', keywords: ['惠昇', '惠昇建設'] },
      { name: '惠國建設', keywords: ['惠國', '惠國建設'] },
      { name: '惠田建設', keywords: ['惠田', '惠田建設'] },
      { name: '惠虹建設', keywords: ['惠虹', '惠虹建設'] },
      { name: '惠智建設', keywords: ['惠智', '惠智建設'] },
      { name: '惠友建設', keywords: ['惠友', '惠友建設'] },
    ],
  },
  jingrui: {
    id: 'jingrui',
    name: '精銳建設',
    parentKeywords: ['精銳', '精銳建設'],
    subsidiaries: [],
  },
  shuntien: {
    id: 'shuntien',
    name: '順天建設',
    stockCode: '5525',
    parentKeywords: ['順天', '順天建設'],
    subsidiaries: [{ name: '添美營造', keywords: ['添美營造'] }],
  },
  juhong: {
    id: 'juhong',
    name: '鉅虹建設',
    parentKeywords: ['鉅虹', '鉅虹建設'],
    subsidiaries: [
      { name: '鉅本建設', keywords: ['鉅本', '鉅本建設'] },
      { name: '鉅森建設', keywords: ['鉅森', '鉅森建設'] },
    ],
  },
  panyu: {
    id: 'panyu',
    name: '磐鈺建設',
    parentKeywords: ['磐鈺', '磐鈺建設'],
    subsidiaries: [],
  },
  guoju: {
    id: 'guoju',
    name: '國聚建設',
    parentKeywords: ['國聚', '國聚建設'],
    subsidiaries: [],
  },
  changan: {
    id: 'changan',
    name: '長安建設',
    parentKeywords: ['長安建設', '長安桂冠', '長安慕廈', '長安科博'],
    subsidiaries: [],
  },
  hanyu: {
    id: 'hanyu',
    name: '漢宇建設',
    parentKeywords: ['漢宇', '漢宇建設'],
    subsidiaries: [],
  },
  dacheng: {
    id: 'dacheng',
    name: '大城營建機構',
    parentKeywords: ['大城建設', '大城營建', '大城五月天', '大城仰雲', '大城'],
    subsidiaries: [{ name: '台灣亞銳士', keywords: ['亞銳士', '台灣亞銳士'] }],
  },
  kunyue: {
    id: 'kunyue',
    name: '坤悅開發',
    stockCode: '5206',
    parentKeywords: ['坤悅', '坤悅開發'],
    subsidiaries: [
      { name: '坤聯發建設', keywords: ['坤聯發'] },
      { name: '坤聯富建設', keywords: ['坤聯富'] },
    ],
  },
  dengyang: {
    id: 'dengyang',
    name: '登陽建設',
    parentKeywords: ['登陽', '登陽建設'],
    subsidiaries: [],
  },
  yuanjun: {
    id: 'yuanjun',
    name: '元鈞建設',
    parentKeywords: ['元鈞', '元鈞建設'],
    subsidiaries: [],
  },

  // Taoyuan / Hsinchu / Miaoli
  kunshan: {
    id: 'kunshan',
    name: '坤山建設',
    parentKeywords: ['坤山', '坤山建設'],
    subsidiaries: [],
  },
  banmutang: {
    id: 'banmutang',
    name: '半畝塘',
    parentKeywords: ['半畝塘', '若山'],
    subsidiaries: [],
  },
  yelin: {
    id: 'yelin',
    name: '椰林建設',
    parentKeywords: ['椰林', '椰林建設'],
    subsidiaries: [],
  },
  dexin: {
    id: 'dexin',
    name: '德鑫建設',
    parentKeywords: ['德鑫', '德鑫建設'],
    subsidiaries: [],
  },
  zhaoyang: {
    id: 'zhaoyang',
    name: '昭揚建築',
    parentKeywords: ['昭揚', '昭揚建築', '昭揚建設'],
    subsidiaries: [],
  },
  jingmao: {
    id: 'jingmao',
    name: '京懋建設',
    parentKeywords: ['京懋', '京懋建設'],
    subsidiaries: [],
  },
  zhufeng: {
    id: 'zhufeng',
    name: '竹風建設',
    parentKeywords: ['竹風', '竹風建設'],
    subsidiaries: [],
  },
  fongyi: {
    id: 'fongyi',
    name: '豐邑機構',
    parentKeywords: ['豐邑', '豐邑建設'],
    subsidiaries: [{ name: '浩瀚開發', keywords: ['浩瀚', '浩瀚開發'] }],
  },
  changyi: {
    id: 'changyi',
    name: '昌益建設',
    parentKeywords: ['昌益', '昌益建設'],
    subsidiaries: [],
  },

  // Tainan / Kaohsiung / Pingtung
  huangyuan: {
    id: 'huangyuan',
    name: '皇苑建設',
    parentKeywords: ['皇苑', '皇苑建設'],
    subsidiaries: [],
  },
  dingyu: {
    id: 'dingyu',
    name: '鼎宇建設',
    parentKeywords: ['鼎宇', '鼎宇建設'],
    subsidiaries: [],
  },
  fudu: {
    id: 'fudu',
    name: '府都建設',
    parentKeywords: ['府都', '府都建設'],
    subsidiaries: [],
  },
  fuli: {
    id: 'fuli',
    name: '富立建設',
    parentKeywords: ['富立', '富立建設'],
    subsidiaries: [],
  },
  guocheng: {
    id: 'guocheng',
    name: '國城建設',
    parentKeywords: ['國城', '國城建設'],
    subsidiaries: [],
  },
  xionggang: {
    id: 'xionggang',
    name: '雄崗建設',
    parentKeywords: ['雄崗', '雄崗建設'],
    subsidiaries: [],
  },
  kingstown: {
    id: 'kingstown',
    name: '京城建設',
    stockCode: '2524',
    parentKeywords: ['京城建設', '京城天贊', '京城美術'],
    subsidiaries: [],
  },
  taijia: {
    id: 'taijia',
    name: '泰嘉開發',
    parentKeywords: ['泰嘉', '泰嘉開發'],
    subsidiaries: [],
  },
  yongxin: {
    id: 'yongxin',
    name: '永信建設',
    stockCode: '5508',
    parentKeywords: ['永信建設', '永信'],
    subsidiaries: [],
  },
  chengyang: {
    id: 'chengyang',
    name: '城揚建設',
    parentKeywords: ['城揚', '城揚建設'],
    subsidiaries: [],
  },
  longda: {
    id: 'longda',
    name: '隆大營建',
    stockCode: '5519',
    parentKeywords: ['隆大', '隆大營建'],
    subsidiaries: [],
  },
  taipu: {
    id: 'taipu',
    name: '太普建設',
    parentKeywords: ['太普', '太普建設'],
    subsidiaries: [],
  },
  qingjinglin: {
    id: 'qingjinglin',
    name: '清景麟建築',
    parentKeywords: ['清景麟'],
    subsidiaries: [],
  },
};

function makeRegionalEntry(
  regionId: BuilderRegionId,
  regionLabel: string,
  builderId: keyof typeof CORE_BUILDERS,
  tier: BuilderTier,
  description: string
): BuilderGroupDto {
  const core = CORE_BUILDERS[builderId];
  return {
    id: core.id,
    regionId,
    tier,
    name: core.name,
    stockCode: core.stockCode,
    regions: [regionLabel],
    description,
    parentKeywords: core.parentKeywords,
    subsidiaries: core.subsidiaries,
  };
}

export const BUILDER_REGION_CATALOGS: readonly BuilderRegionCatalogDto[] = [
  // ===================== 1. 雙北 =====================
  {
    id: 'taipei',
    label: '雙北',
    cityCodes: ['A', 'F', 'C'],
    tiers: [
      { id: 'tier0', label: 'Tier 0 雙北頂級', description: '雙北豪宅與建築工藝標竿品牌' },
      { id: 'tier1', label: 'Tier 1 雙北一線', description: '雙北金字招牌與上市口碑建商' },
      { id: 'tier2', label: 'Tier 2 雙北中堅', description: '雙北重劃區人氣與穩健中堅品牌' },
    ],
    groups: [
      makeRegionalEntry('taipei', '雙北', 'yuanli', 'tier0', '台北頂級豪宅代表（和平大苑、信義聯勤）'),
      makeRegionalEntry('taipei', '雙北', 'continental', 'tier0', '欣陸投控旗下，結合國際大師與大陸工程之頂級地標'),
      makeRegionalEntry('taipei', '雙北', 'jut', 'tier0', '強調建築藝術與國際美學設計之雙北頂級品牌'),
      makeRegionalEntry('taipei', '雙北', 'huaku', 'tier0', '雙北上市營建口碑龍頭，住宅與商辦保值性極佳'),
      makeRegionalEntry('taipei', '雙北', 'ruentex', 'tier0', '以「潤泰工學」高防水防震結構品質聞名雙北'),
      makeRegionalEntry('taipei', '雙北', 'guomei', 'tier0', '雙北頂級質感建築代表，外觀比例與社區維護口碑極高'),
      makeRegionalEntry('taipei', '雙北', 'puyuan', 'tier0', '雙北精品建築團隊，重視施工細節與長期售服口碑'),

      makeRegionalEntry('taipei', '雙北', 'cathay', 'tier1', '老字號金字招牌，格局方正、監工嚴謹與高保值性'),
      makeRegionalEntry('taipei', '雙北', 'chonghong', 'tier1', '雙北老牌上市績優建商，財務穩健且工法扎實'),
      makeRegionalEntry('taipei', '雙北', 'kindom', 'tier1', '捷運聯開與高品質社區代表，雙北與新莊均有指標大案'),
      makeRegionalEntry('taipei', '雙北', 'fubon', 'tier1', '金控集團背景，重視綠建築與國際大師合作'),
      makeRegionalEntry('taipei', '雙北', 'hungpoo', 'tier1', '上市優質建商，產品規劃均衡且售服穩健'),
      makeRegionalEntry('taipei', '雙北', 'hongsheng', 'tier1', '帝寶推手宏泰體系上市建商'),
      makeRegionalEntry('taipei', '雙北', 'sanhui', 'tier1', '新北板橋與雙北核心區高口碑品牌建商'),
      makeRegionalEntry('taipei', '雙北', 'zhongyue', 'tier1', '新莊副都心大坪數古典與豪宅指標品牌'),

      makeRegionalEntry('taipei', '雙北', 'shinruenn', 'tier2', '主打氧生宅與質感首換產品之上櫃建商'),
      makeRegionalEntry('taipei', '雙北', 'yeshin', 'tier2', '林口新莊起家之日系精工上櫃建商'),
      makeRegionalEntry('taipei', '雙北', 'lixin', 'tier2', '新北江翠與重劃區指標口碑品牌'),
      makeRegionalEntry('taipei', '雙北', 'jean', 'tier2', '主打時尚物業與都會精品宅之上市品牌'),
      makeRegionalEntry('taipei', '雙北', 'huanghsiang', 'tier2', '雙北老牌上市建商'),
      makeRegionalEntry('taipei', '雙北', 'farglory', 'tier2', '大型上市建商，新莊副都心與林口有多個指標社區'),
      makeRegionalEntry('taipei', '雙北', 'daLi', 'tier2', '軌道經濟推案代表之上市建商'),
      makeRegionalEntry('taipei', '雙北', 'shining', 'tier2', '主打涵碧樓飯店式度假公設美學，新莊具代表作'),
    ],
  },

  // ===================== 2. 台中／中部 =====================
  {
    id: 'taichung',
    label: '台中／中部',
    cityCodes: ['B', 'N', 'M', 'P'],
    tiers: [
      { id: 'tier0', label: 'Tier 0 台中頂級', description: '台中七期與國美館頂級豪宅標竿' },
      { id: 'tier1', label: 'Tier 1 台中一線', description: '台中換屋首選與高轉手口碑品牌' },
      { id: 'tier2', label: 'Tier 2 台中中堅', description: '台中各重劃區人氣自住與質感建商' },
    ],
    groups: [
      makeRegionalEntry('taichung', '台中／中部', 'lianju', 'tier0', '台中七期豪宅領銜品牌，極致公設美學與社區維護'),
      makeRegionalEntry('taichung', '台中／中部', 'baohui', 'tier0', '台中國際現代玻璃帷幕地標豪宅代表，高隱私規格'),
      makeRegionalEntry('taichung', '台中／中部', 'longbao', 'tier0', '台中人文良心建商標竿，臻邸系列口碑極佳'),
      makeRegionalEntry('taichung', '台中／中部', 'shuangxiangyuan', 'tier0', '台中豪宅 3.0 私廚與頂級禮賓物業代表品牌'),
      makeRegionalEntry('taichung', '台中／中部', 'youju', 'tier0', '國美館與七期現代大器豪宅口碑建商'),
      makeRegionalEntry('taichung', '台中／中部', 'lufu', 'tier0', '台中生機建築與垂直森林開創者，配備生機秘書維護'),
      makeRegionalEntry('taichung', '台中／中部', 'continental', 'tier0', '台中七期寶格、麗格、豐蒔國際大師地標代表'),

      makeRegionalEntry('taichung', '台中／中部', 'huiyu', 'tier1', '台中換屋與自住神級口碑建商，中古屋轉手性極強'),
      makeRegionalEntry('taichung', '台中／中部', 'jingrui', 'tier1', '台中單元二、14期綠意與藝術住宅代表品牌'),
      makeRegionalEntry('taichung', '台中／中部', 'cathay', 'tier1', '台中老字號金字招牌，格局方正與高保值性'),
      makeRegionalEntry('taichung', '台中／中部', 'huaku', 'tier1', '北台灣績優上市建商跨足台中水湳與 14 期指標作'),
      makeRegionalEntry('taichung', '台中／中部', 'jut', 'tier1', '台中老佛爺等國際大師美學地標品牌'),
      makeRegionalEntry('taichung', '台中／中部', 'fubon', 'tier1', '台中富邦天空樹、新市政等綠建築代表品牌'),
      makeRegionalEntry('taichung', '台中／中部', 'shuntien', 'tier1', '台中老牌上市口碑建商，水湳與核心換屋市場評價佳'),
      makeRegionalEntry('taichung', '台中／中部', 'juhong', 'tier1', '台中原創建築美學與微氣候設計口碑建商'),
      makeRegionalEntry('taichung', '台中／中部', 'panyu', 'tier1', '與新加坡 WOHA 合作綠建築聞名之台中質感建商'),

      makeRegionalEntry('taichung', '台中／中部', 'guoju', 'tier2', '台中人氣自住換屋品牌，格局與建材配置評價良好'),
      makeRegionalEntry('taichung', '台中／中部', 'changan', 'tier2', '台中深耕低調口碑建商，住戶滿意度高'),
      makeRegionalEntry('taichung', '台中／中部', 'hanyu', 'tier2', '台中北屯與單元重劃區指標質感建商'),
      makeRegionalEntry('taichung', '台中／中部', 'dacheng', 'tier2', '台中北屯與機捷深耕建商，推案穩健'),
      makeRegionalEntry('taichung', '台中／中部', 'kunyue', 'tier2', '台中上櫃建商，主打質感自住社區'),
      makeRegionalEntry('taichung', '台中／中部', 'dengyang', 'tier2', '台中北屯、南屯大型深耕口碑建商'),
      makeRegionalEntry('taichung', '台中／中部', 'yuanjun', 'tier2', '台中西屯、北屯品質評價穩定之中堅建商'),
      makeRegionalEntry('taichung', '台中／中部', 'chonghong', 'tier2', '北台灣上市建商跨足台中梧棲與重劃區推案'),
      makeRegionalEntry('taichung', '台中／中部', 'kindom', 'tier2', '台中捷運沿線與文心路指標社區建商'),
      makeRegionalEntry('taichung', '台中／中部', 'yeshin', 'tier2', '跨足台中 14 期與重劃區之日系精工上櫃建商'),
      makeRegionalEntry('taichung', '台中／中部', 'shining', 'tier2', '台中老牌飯店式公設美學建商'),
      makeRegionalEntry('taichung', '台中／中部', 'jean', 'tier2', '跨足台中精品宅市場之上市品牌'),
      makeRegionalEntry('taichung', '台中／中部', 'farglory', 'tier2', '大型上市建商，台中清水、北屯與單元重劃區有多案'),
      makeRegionalEntry('taichung', '台中／中部', 'daLi', 'tier2', '台中高鐵與軌道經濟推案上市建商'),
    ],
  },

  // ===================== 3. 桃竹苗 =====================
  {
    id: 'taoyuan_hsinchu',
    label: '桃竹苗',
    cityCodes: ['H', 'O', 'J', 'K'],
    tiers: [
      { id: 'tier0', label: 'Tier 0 桃竹頂級', description: '桃園藝文與竹北高鐵頂級口碑標竿' },
      { id: 'tier1', label: 'Tier 1 桃竹一線', description: '桃竹自住與科技族群高指名品牌' },
      { id: 'tier2', label: 'Tier 2 桃竹中堅', description: '桃竹主流深耕與大型上市中堅品牌' },
    ],
    groups: [
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'zhongyue', 'tier0', '桃園藝文與青埔頂級豪宅代表品牌'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'kunshan', 'tier0', '竹北高鐵與新竹地區神級口碑建商，轉手保值性極強'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'banmutang', 'tier0', '新竹若山系列自然建築與垂直綠化頂級標竿'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'huiyu', 'tier0', '竹北高鐵與新竹區極高指名度之口碑建商'),

      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'cathay', 'tier1', '桃竹地區老字號金字招牌，格局方正保值'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'puyuan', 'tier1', '桃園青埔與航空城精品建築高口碑品牌'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'huaku', 'tier1', '跨足桃園青埔與桃竹指標住宅之上市龍頭'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'chonghong', 'tier1', '龜山 A7 與林口桃園生活圈老牌上市口碑建商'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'yelin', 'tier1', '竹北重劃區高人氣自住口碑建商'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'dexin', 'tier1', '新竹與竹北深耕質感住宅品牌'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'zhaoyang', 'tier1', '桃園藝文、中路與小檜溪知名在地口碑品牌'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'jingmao', 'tier1', '桃園青埔與中路高質感換屋代表品牌'),

      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'shinruenn', 'tier2', '青埔與機捷沿線人氣質感首換上櫃建商'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'yeshin', 'tier2', '林口龜山與桃園重劃區日系精工品牌'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'zhufeng', 'tier2', '竹北與青埔深耕在地質感建商'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'fongyi', 'tier2', '新竹大型推案集團，社區規模完整'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'changyi', 'tier2', '新竹在地老牌大型深耕建商'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'farglory', 'tier2', '桃園與新竹重劃區大型上市建商'),
      makeRegionalEntry('taoyuan_hsinchu', '桃竹苗', 'kindom', 'tier2', '桃園青埔與機捷沿線上市品牌'),
    ],
  },

  // ===================== 4. 南高屏 =====================
  {
    id: 'tainan_kaohsiung',
    label: '南高屏',
    cityCodes: ['I', 'Q', 'D', 'E', 'T'],
    tiers: [
      { id: 'tier0', label: 'Tier 0 南高頂級', description: '高雄美術館農十六與台南頂級口碑標竿' },
      { id: 'tier1', label: 'Tier 1 南高一線', description: '南台灣指標地標與高評價一線品牌' },
      { id: 'tier2', label: 'Tier 2 南高中堅', description: '南台灣深耕成屋口碑與上市中堅品牌' },
    ],
    groups: [
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'huangyuan', 'tier0', '高雄美術館與農十六頂級豪宅口碑第一品牌'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'dingyu', 'tier0', '高雄美術館與橋頭新市鎮高規格精工口碑建商'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'fudu', 'tier0', '台南豪宅與人文建築極致口碑標竿'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'fuli', 'tier0', '台南良心建築代表，施工品質與售後口碑極高'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'cathay', 'tier0', '南台灣中古與新屋保值性最強的老牌金字招牌'),

      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'guocheng', 'tier1', '高雄亞灣定潮等國際大師地標推手'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'xionggang', 'tier1', '高雄農十六與美術館大坪數豪宅代表品牌'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'kingstown', 'tier1', '高雄上市龍頭，美術館與農十六高階系列具指標性'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'continental', 'tier1', '跨足高雄亞灣與南台灣之國際精品地標建商'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'huaku', 'tier1', '全國上市營建龍頭跨足南台灣指標推案'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'taijia', 'tier1', '台南安平與九份子高質感設計口碑建商'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'farglory', 'tier1', '高雄亞灣 THE ONE 與台南大型指標上市建商'),

      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'yongxin', 'tier2', '高雄老牌上市先建後售成屋口碑建商'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'chengyang', 'tier2', '高雄深耕多年、推案遍布核心區之大型口碑建商'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'longda', 'tier2', '高雄上市營建股，施工穩健評價佳'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'taipu', 'tier2', '高雄質感自住住宅口碑品牌'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'qingjinglin', 'tier2', '南台灣高人氣重劃區質感推案品牌'),
      makeRegionalEntry('tainan_kaohsiung', '南高屏', 'daLi', 'tier2', '高雄與台南高鐵軌道經濟上市建商'),
    ],
  },

  // ===================== 5. 全台通用 =====================
  {
    id: 'national',
    label: '全台通用',
    cityCodes: ['G', 'U', 'V'],
    tiers: [
      { id: 'tier0', label: 'Tier 0 全台頂級', description: '全國指標頂級建築工藝品牌' },
      { id: 'tier1', label: 'Tier 1 全台一線', description: '全國金字招牌與上市口碑建商' },
      { id: 'tier2', label: 'Tier 2 全台中堅', description: '全國主流上市與大型口碑建商' },
    ],
    groups: [
      makeRegionalEntry('national', '全台通用', 'continental', 'tier0', '欣陸投控旗下，結合國際大師之全國頂級地標'),
      makeRegionalEntry('national', '全台通用', 'huaku', 'tier0', '全國上市績優營建龍頭，住宅保值性佳'),
      makeRegionalEntry('national', '全台通用', 'ruentex', 'tier0', '以「潤泰工學」高結構與防水品質聞名全台'),

      makeRegionalEntry('national', '全台通用', 'cathay', 'tier1', '全台老字號金字招牌，格局方正保值性強'),
      makeRegionalEntry('national', '全台通用', 'chonghong', 'tier1', '老牌上市績優建商，財務穩健工法扎實'),
      makeRegionalEntry('national', '全台通用', 'kindom', 'tier1', '上市口碑建商，社區規劃與品質穩定'),
      makeRegionalEntry('national', '全台通用', 'fubon', 'tier1', '金控集團背景，重視綠建築品質'),

      makeRegionalEntry('national', '全台通用', 'farglory', 'tier2', '全國大型上市建商'),
      makeRegionalEntry('national', '全台通用', 'daLi', 'tier2', '全台軌道經濟推案上市建商'),
      makeRegionalEntry('national', '全台通用', 'yeshin', 'tier2', '日系精工上櫃建商'),
      makeRegionalEntry('national', '全台通用', 'shinruenn', 'tier2', '主打氧生宅之上櫃建商'),
    ],
  },
];

const REGION_BY_ID: ReadonlyMap<BuilderRegionId, BuilderRegionCatalogDto> = new Map(
  BUILDER_REGION_CATALOGS.map((r) => [r.id, r])
);

const CITY_CODE_TO_REGION: ReadonlyMap<string, BuilderRegionId> = new Map(
  BUILDER_REGION_CATALOGS.flatMap((r) => r.cityCodes.map((code) => [code, r.id] as const))
);

const CITY_NAME_TO_REGION: Readonly<Record<string, BuilderRegionId>> = {
  台北市: 'taipei',
  新北市: 'taipei',
  基隆市: 'taipei',
  桃園市: 'taoyuan_hsinchu',
  新竹市: 'taoyuan_hsinchu',
  新竹縣: 'taoyuan_hsinchu',
  苗栗縣: 'taoyuan_hsinchu',
  台中市: 'taichung',
  彰化縣: 'taichung',
  南投縣: 'taichung',
  雲林縣: 'taichung',
  嘉義市: 'tainan_kaohsiung',
  嘉義縣: 'tainan_kaohsiung',
  台南市: 'tainan_kaohsiung',
  高雄市: 'tainan_kaohsiung',
  屏東縣: 'tainan_kaohsiung',
  宜蘭縣: 'national',
  花蓮縣: 'national',
  台東縣: 'national',
};

export function resolveBuilderRegionId(input?: {
  readonly cityCode?: string;
  readonly city?: string;
}): BuilderRegionId {
  if (input?.cityCode) {
    const byCode = CITY_CODE_TO_REGION.get(input.cityCode.trim().toUpperCase());
    if (byCode) return byCode;
  }
  if (input?.city) {
    const normalized = input.city.trim().replace(/臺/g, '台');
    const byName = CITY_NAME_TO_REGION[normalized];
    if (byName) return byName;
  }
  return 'national';
}

export function getBuilderRegionCatalog(regionId: BuilderRegionId): BuilderRegionCatalogDto {
  return REGION_BY_ID.get(regionId) ?? REGION_BY_ID.get('national')!;
}

export function getBuilderCatalogForCity(cityCode?: string, city?: string): BuilderRegionCatalogDto {
  return getBuilderRegionCatalog(resolveBuilderRegionId({ cityCode, city }));
}
