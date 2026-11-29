// Pembantu AirDrop (29 Nov 2026, Mira: "fikirkan cara tanpa perlu tekan").
// Tekan "Accept" pada notifikasi AirDrop di Mac mini secara automatik, HANYA bila kad dalam Studio sedang menunggu AirDrop
// (airdrop_state.json ada "wait" atau "lwait" yang belum tamat). Di luar masa tu, tiada apa ditekan.
// Perlu kebenaran Accessibility (System Settings > Privacy & Security > Accessibility > Miracikcit AirDrop).
// Jalan sebagai app sendiri melalui launchd (com.miracikcit.airaccept). Kompil semula = kebenaran perlu diberi semula.
// `airaccept --dump` = cetak pokok UI Notification Center (untuk baiki kalau macOS tukar rupa notifikasi).
import Cocoa
import ApplicationServices

let home = NSHomeDirectory()
let stateP = home + "/MiracikcitTranscribe/airdrop_state.json"
let beatP = home + "/MiracikcitTranscribe/airaccept.json"
let logP = home + "/MiracikcitTranscribe/logs/airaccept.log"
let words = ["accept", "terima"]
let apps: Set<String> = ["com.apple.notificationcenterui", "com.apple.UserNotificationCenter", "com.apple.sharingd"]
var clicks = 0
var lastClick = 0.0

func log(_ s: String) {
    let line = "\(ISO8601DateFormatter().string(from: Date())) \(s)\n"
    if let h = FileHandle(forWritingAtPath: logP) { h.seekToEndOfFile(); h.write(line.data(using: .utf8)!); h.closeFile() }
    else { try? line.write(toFile: logP, atomically: true, encoding: .utf8) }
}

func active() -> Bool {
    guard let d = FileManager.default.contents(atPath: stateP),
          let j = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] else { return false }
    let now = Date().timeIntervalSince1970
    for k in ["wait", "lwait"] {
        if let w = j[k] as? [String: Any], let u = w["until"] as? Double, u > now { return true }
    }
    return false
}

func attr(_ e: AXUIElement, _ a: String) -> AnyObject? {
    var v: AnyObject?
    return AXUIElementCopyAttributeValue(e, a as CFString, &v) == .success ? v : nil
}
func s(_ e: AXUIElement, _ a: String) -> String { (attr(e, a) as? String) ?? "" }
func kids(_ e: AXUIElement) -> [AXUIElement] { (attr(e, kAXChildrenAttribute) as? [AXUIElement]) ?? [] }
func parent(_ e: AXUIElement) -> AXUIElement? {
    guard let p = attr(e, kAXParentAttribute) else { return nil }
    return (p as! AXUIElement)
}
func actions(_ e: AXUIElement) -> [String] {
    var a: CFArray?
    return AXUIElementCopyActionNames(e, &a) == .success ? ((a as? [String]) ?? []) : []
}
func label(_ e: AXUIElement) -> String {
    [kAXTitleAttribute, kAXDescriptionAttribute, kAXValueAttribute, "AXLabel", kAXIdentifierAttribute].map { s(e, $0) }.joined(separator: " ")
}
func text(_ e: AXUIElement, _ d: Int = 0) -> String {
    if d > 8 { return "" }
    return ([label(e)] + kids(e).map { text($0, d + 1) }).joined(separator: " ")
}
func isWord(_ t: String) -> Bool {
    let l = t.lowercased()
    return words.contains { w in l.range(of: "\\b\(w)\\b", options: .regularExpression) != nil }
}
// Notifikasi ni datang dari AirDrop? Semak teks elemen itu sendiri dan sehingga 4 induk.
func fromAirDrop(_ e: AXUIElement) -> Bool {
    var cur: AXUIElement? = e
    for _ in 0..<5 {
        guard let c = cur else { return false }
        if text(c).lowercased().contains("airdrop") { return true }
        cur = parent(c)
    }
    return false
}

// Cari butang "Accept" (atau tindakan bernama Accept pada kumpulan notifikasi) dan tekan.
func scan(_ e: AXUIElement, _ d: Int = 0) -> Bool {
    if d > 12 { return false }
    let role = s(e, kAXRoleAttribute)
    let acts = actions(e)
    if role == kAXButtonRole as String && isWord(label(e)) && fromAirDrop(e) {
        if AXUIElementPerformAction(e, kAXPressAction as CFString) == .success { return true }
    }
    for a in acts where a != kAXPressAction as String && isWord(a) {
        if fromAirDrop(e) && AXUIElementPerformAction(e, a as CFString) == .success { return true }
    }
    for k in kids(e) { if scan(k, d + 1) { return true } }
    return false
}

// Notification Center tak tersenarai dalam runningApplications: cari juga ikut nama proses (pgrep).
func pids(_ name: String) -> [pid_t] {
    let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/bin/pgrep"); p.arguments = ["-x", name]
    let pipe = Pipe(); p.standardOutput = pipe
    do { try p.run() } catch { return [] }
    p.waitUntilExit()
    let out = String(data: pipe.fileHandleForReading.readDataToEndOfFile(), encoding: .utf8) ?? ""
    return out.split(separator: "\n").compactMap { pid_t($0.trimmingCharacters(in: .whitespaces)) }
}
func targets() -> [(String, pid_t)] {
    var out: [(String, pid_t)] = []
    for n in ["NotificationCenter", "UserNotificationCenter"] { for p in pids(n) { out.append((n, p)) } }
    for a in NSWorkspace.shared.runningApplications where apps.contains(a.bundleIdentifier ?? "") {
        if !out.contains(where: { $0.1 == a.processIdentifier }) { out.append((a.localizedName ?? "", a.processIdentifier)) }
    }
    return out
}

func dump(_ e: AXUIElement, _ d: Int = 0) {
    if d > 12 { return }
    print(String(repeating: "  ", count: d) + "\(s(e, kAXRoleAttribute)) [\(label(e).trimmingCharacters(in: .whitespaces))] actions=\(actions(e))")
    for k in kids(e) { dump(k, d + 1) }
}

func beat(_ trusted: Bool, _ on: Bool) {
    let j: [String: Any] = ["trusted": trusted, "active": on, "clicks": clicks, "last": lastClick, "at": Date().timeIntervalSince1970]
    if let d = try? JSONSerialization.data(withJSONObject: j) { try? d.write(to: URL(fileURLWithPath: beatP), options: .atomic) }
}

if CommandLine.arguments.contains("--dump") {
    print("trusted:", AXIsProcessTrusted())
    for (n, p) in targets() { print("== \(n) \(p)"); dump(AXUIElementCreateApplication(p)) }
    exit(0)
}

// Minta kebenaran sekali (macOS tunjuk tetingkap "Open System Settings").
let opt = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
var trusted = AXIsProcessTrustedWithOptions(opt)
log("mula, trusted=\(trusted)")
var lastBeat = 0.0
while true {
    let on = active()
    trusted = AXIsProcessTrusted()
    if on && trusted {
        for (n, p) in targets() {
            if scan(AXUIElementCreateApplication(p)) {
                clicks += 1
                lastClick = Date().timeIntervalSince1970
                log("Accept ditekan (\(n))")
                break
            }
        }
    }
    let now = Date().timeIntervalSince1970
    if now - lastBeat > 20 { beat(trusted, on); lastBeat = now }
    Thread.sleep(forTimeInterval: on ? 1 : 5)
}
