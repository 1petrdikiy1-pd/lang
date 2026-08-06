import Cocoa
import WebKit

final class AppDelegate: NSObject, NSApplicationDelegate {
    var window: NSWindow!
    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = [.audio]
        let web = WKWebView(frame: .zero, configuration: config)
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 820), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Фокус · Српски"
        window.contentView = web
        window.center(); window.makeKeyAndOrderFront(nil)
        let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
        web.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
    }
}
let app = NSApplication.shared
let delegate = AppDelegate(); app.delegate = delegate
app.setActivationPolicy(.regular); app.activate(ignoringOtherApps: true); app.run()
