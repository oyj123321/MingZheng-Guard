"""Build the review subset from a pinned DATA.GOV.HK XML file."""
import json,sys,re,hashlib
import xml.etree.ElementTree as ET
from pathlib import Path
from opencc import OpenCC
MAIN=[
 [
  "附子理中丸",
  "Z20044273",
  "制附子 党参 炒白术 干姜 甘草",
  "https://www.tongrentang.com/menu72d9046dd63948f9bebfc6f76188bd74/newsDetail/1a72bdde1a7d49a58ffaee931cfdb97b.html"
 ],
 [
  "补中益气丸",
  "Z11020244",
  "炙黄芪 党参 炙甘草 炒白术 当归 升麻 柴胡 陈皮",
  "https://www.tongrentang.com/menu55/newsDetail/211.html"
 ],
 [
  "参苓白术散",
  "Z11020755",
  "人参 茯苓 炒白术 山药 炒白扁豆 莲子 炒薏苡仁 砂仁 桔梗 甘草",
  "https://www.tongrentang.com/menu55/newsDetail/207.html"
 ],
 [
  "人参归脾丸",
  "Z11020104",
  "人参 麸炒白术 茯苓 蜜炙甘草 蜜炙黄芪 当归 木香 远志（去心甘草炙） 龙眼肉 炒酸枣仁",
  "https://www.tongrentang.com/menu55/newsDetail/393.html"
 ],
 [
  "加味逍遥丸",
  "Z11020248",
  "柴胡 当归 白芍 麸炒白术 茯苓 甘草 牡丹皮 姜炙栀子 薄荷",
  "https://www.tongrentang.com/menu2a48f95de395477a98c18dea85e42b9c/newsDetail/751faeaedc7446bda559d79452d7b966.html"
 ],
 [
  "二陈丸",
  "Z11020652",
  "陈皮 制半夏 茯苓 甘草",
  "https://www.tongrentang.com/menuada064aacb6e4af7bb2f93d2c45f9919/newsDetail/19ff499d043d4aca8396ef7c23ff6be4.html"
 ],
 [
  "安宫牛黄丸",
  "Z11020076",
  "牛黄 水牛角浓缩粉 麝香 珍珠 朱砂 雄黄 黄连 黄芩 栀子 郁金 冰片",
  "https://gf.tongrentang.com/menu1145/gfDetail/1254.html"
 ],
 [
  "人参健脾丸",
  "Z11020106",
  "人参 麸炒白术 茯苓 山药 陈皮 木香 砂仁 炙黄芪 当归 炒酸枣仁 制远志",
  "https://www.tongrentang.com/menu72d9046dd63948f9bebfc6f76188bd74/newsDetail/150d988d68ac41369a0f44aa3c9aec81.html"
 ],
 [
  "八珍益母丸",
  "Z11020099",
  "益母草 党参 炒白术 茯苓 甘草 当归 酒白芍 川芎 熟地黄",
  "https://gf.tongrentang.com/menu1145/gfDetail/1231.html"
 ],
 [
  "复方小活络丸",
  "Z11020012",
  "川乌（甘草银花炙） 草乌（甘草银花炙） 当归 川芎 白芍 地龙 制乳香 制没药 醋炙香附 酒炙胆南星",
  "https://gf.tongrentang.com/menu1145/gfDetail/1250.html"
 ]
]
# 0.28 胰腺癌常用内地中成药与辅助用药：药名、国药准字编号、标签成分、剂型、上市许可持有人/生产企业、来源页。
# 编号与成分仅用于按包装定位标签线索，须核对实物与官方数据库。
PDAC28=[
 ["西黄丸","Z11020073","牛黄 麝香 醋乳香 醋没药","糊丸","北京同仁堂科技发展股份有限公司制药厂 · 第三方药品资料，待核官方数据库","https://ypk.39.net/509432/manual"],
 ["平消胶囊","Z61021330","郁金 马钱子粉 仙鹤草 五灵脂 白矾 硝石 制干漆 麸炒枳壳","胶囊剂","西安正大制药有限公司 · 第三方药品资料，待核官方数据库","https://ypk.39.net/509431/"],
 ["复方斑蝥胶囊","Z52020238","斑蝥 刺五加 半枝莲 黄芪 女贞子 山茱萸 人参 三棱 莪术 熊胆粉 甘草","胶囊剂","贵州益佰制药股份有限公司 · 第三方药品资料，待核官方数据库","https://ypk.39.net/673449/manual"],
 ["艾迪注射液","Z52020236","斑蝥 人参 黄芪 刺五加","注射液","贵州益佰制药股份有限公司 · 第三方药品资料，待核官方数据库","https://ypk.99.com.cn/DrugInstructions/7795.html"],
 ["贞芪扶正胶囊","Z20013244","黄芪 女贞子","胶囊剂","贵州信邦制药股份有限公司 · 第三方药品资料，待核官方数据库","https://ypk.39.net/787419/"],
 ["贞芪扶正胶囊","Z62020414","黄芪 女贞子","胶囊剂","甘肃扶正药业科技股份有限公司 · 第三方药品资料，待核官方数据库","https://ypk.39.net/509508/"],
 ["复方苦参注射液","Z14021231","苦参 白土苓","注射液","山西振东制药股份有限公司 · 第三方药品资料，待核官方数据库","https://www.yaopinnet.com/zhongyao/zy4942o.htm"],
 ["参芪扶正注射液","Z19990065","党参 黄芪","注射液","丽珠集团利民制药厂 · 第三方药品资料，待核官方数据库","https://www.xinyao.com.cn/yaopin/s210081.htm"],
 ["血府逐瘀胶囊","Z12020223","炒桃仁 红花 赤芍 川芎 麸炒枳壳 柴胡 桔梗 当归 地黄 牛膝 甘草","胶囊剂","天津宏仁堂药业有限公司 · 第三方药品资料，待核官方数据库","https://ypk.39.net/510042/manual"],
 ["复方丹参滴丸","Z10950111","丹参 三七 冰片","滴丸","天士力医药集团股份有限公司 · 第三方药品资料，待核官方数据库","https://ypk.39.net/510077/manual"],
 ["京制牛黄解毒丸","Z20044281","黄连 黄柏 石膏 金银花 薄荷 桔梗 连翘 大黄 黄芩 姜炙栀子 菊花 荆芥穗 防风 旋覆花 白芷 川芎 微炒蔓荆子 蚕砂 甘草 人工牛黄 冰片","大蜜丸","北京同仁堂科技发展股份有限公司制药厂","https://www.tongrentang.com/menu55/newsDetail/379.html"],
 ["十全大补酒","Z11020354","党参 炒白术 茯苓 蜜炙甘草 当归 川芎 炒白芍 熟地黄 蜜炙黄芪 肉桂","酒剂","北京同仁堂股份有限公司同仁堂药酒厂","https://gf.tongrentang.com/menu1145/gfDetail/1061.html"],
 ["杞菊地黄丸","Z20044277","枸杞子 菊花 熟地黄 酒萸肉 牡丹皮 山药 茯苓 泽泻","水蜜丸","北京同仁堂股份有限公司","https://www.tongrentang.com/menu55/newsDetail/213.html"],
]
SOURCE="https://data.gov.hk/tc-data/dataset/hk-dh-cmd-cmd-list-of-proprietary-chinese-medicine"
CREDIT="香港特别行政区政府卫生署及相关机构拥有原数据知识产权 · DATA.GOV.HK · 中成药名单（筛选及简体转换）"
def build(raw):
    cc=OpenCC("t2s")
    rows=[dict(name=n,id=i,items=a.split(),url=u,form="水丸" if n=="补中益气丸" else n[-1],holder="同仁堂产品资料 · 待核包装",region="内地") for n,i,a,u in MAIN]
    rows+=[dict(name=n,id=i,items=a.split(),url=u,form=f,holder=h,region="内地") for n,i,a,f,h,u in PDAC28]
    for p in ET.fromstring(raw).iter("pcm"):
        forms=p.findall("dosage_forms/dosage")
        if len(forms)!=1 or list(p.findall("combined_dosage/*")):continue
        d=forms[0]
        label=d.get("active_label","")
        name=cc.convert(p.get("productName"))
        items=cc.convert(label)
        if d.get("dosage_form") not in ["丸劑","片劑","膠囊劑","糖衣片"]:continue
        if not re.fullmatch("[一-鿿]{2,15}(丸|片|胶囊)",name):continue
        if not re.fullmatch("[一-鿿]{2,9}(，[一-鿿]{2,9}){1,24}",items) or re.search("等|或|及|其他",items):continue
        if not re.fullmatch("HKC-[0-9]{5}",p.get("pcmNo")):continue
        rows.append(dict(name=name,id=p.get("pcmNo"),items=items.split("，"),original=label,holder=p.get("regHolderApplicant"),
                         brand=p.get("productTM"),form=d.get("dosage_form"),region="香港",url=SOURCE))
    assert len({x["id"] for x in rows})==len(rows)>100
    print(len(rows),len(set(i for r in rows for i in r["items"])))
    return dict(credit=CREDIT,terms="https://data.gov.hk/en/terms-and-conditions",xml="https://www.cmchk.org.hk/datagovhk/psistore/pcm/list_of_pcm_tc.xml",sha256=hashlib.sha256(raw).hexdigest(),rows=rows)
if __name__=="__main__":
    Path("products26.json").write_text(json.dumps(build(Path(sys.argv[1]).read_bytes()),ensure_ascii=False,separators=(',',':')),'utf8')
