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
SOURCE="https://data.gov.hk/tc-data/dataset/hk-dh-cmd-cmd-list-of-proprietary-chinese-medicine"
CREDIT="香港特别行政区政府卫生署及相关机构拥有原数据知识产权 · DATA.GOV.HK · 中成药名单（筛选及简体转换）"
def build(raw):
    cc=OpenCC("t2s")
    rows=[dict(name=n,id=i,items=a.split(),url=u,form="水丸" if n=="补中益气丸" else n[-1],holder="同仁堂产品资料 · 待核包装",region="内地") for n,i,a,u in MAIN]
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
