import Foundation

// Cover the library's GitHub release and both optional mirror hosts.
let releases = "https://github.com/ignorantichliebedich/arknights-nomad-city/releases"
for link in [releases, releases + "/download/music/test.zip",
             "https://pan.baidu.com/s/album?pwd=1234", "https://pan.quark.cn/s/album"] {
    let target = URL(string: link)!
    precondition(LocalSite.musicLink(target, from: LocalSite.home))
    precondition(!LocalSite.musicLink(target, from: nil))
    precondition(!LocalSite.musicLink(target, from: URL(string: "http://127.0.0.1:3132/")))
}
for link in ["https://github.com/login", "http://github.com/o/r/releases",
             "https://github.com.example.org/o/r/releases", "https://guest@pan.quark.cn/s/id",
             "https://pan.baidu.com:9999/s/id", "https://example.org/s/album",
             "file:///music.zip", "https://pan.quark.cn/"] {
    precondition(!LocalSite.musicLink(URL(string: link)!, from: LocalSite.home))
}
print("PASS music download destinations and originating page")
