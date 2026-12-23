import UIKit
import WebKit
import SwiftUI

@main
final class VelthrainApp: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: nil, sessionRole: session.role)
        config.delegateClass = GameScene.self
        return config
    }
}

final class GameScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = GameController()
        self.window = window
        window.makeKeyAndVisible()
    }
}

// WKUserContentController retains its handlers for the lifetime of the web view.
private final class GameBridge: NSObject, WKScriptMessageHandler {
    weak var owner: GameController?
    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        owner?.receive(message)
    }
}

final class GameController: UIViewController, WKNavigationDelegate, WKDownloadDelegate {
    private static let endpoint = URL(string: "https://relax.inspaired.tech/velthrain/")!
    private static let privacy = endpoint.absoluteString + "privacy.html"
    private static let externalLinks: Set<String> = [
        privacy, privacy + "#cs", privacy + "#en", "mailto:mirda.dusi@gmail.com"
    ]
    private let ink = UIColor(red: 0.027, green: 0.063, blue: 0.090, alpha: 1)
    private let gold = UIColor(red: 0.894, green: 0.765, blue: 0.518, alpha: 1)
    private let cover = UIView()
    private let sky = CAGradientLayer()
    private let progress = UIProgressView(progressViewStyle: .default)
    private var observation: NSKeyValueObservation?
    private let message = UILabel()
    private let retry = UIButton(type: .system)
    private var game: WKWebView!
    private var current: WKNavigation?
    private var timeout: Timer?
    private var probing = false
    private var gameReady = false
    // Keep this expression identical to the Android probe. The localized
    // application may still be loading when the first Reload button appears.
    private static let startupState = """
        (function() { var state = document.documentElement.dataset.startup;if (state !== undefined) return state;return document.querySelector('#panel button, #play:not([hidden])') ? 'ready' : 'loading'; })()
        """
    private var transfers: [ObjectIdentifier: URL] = [:]
    private var settings = DeviceSettings.load()
    private var lastHaptic = Date.distantPast
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = ink
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.limitsNavigationsToAppBoundDomains = true
        config.applicationNameForUserAgent = "VelthrainiOS/0.32.0"
        let bridge = GameBridge()
        bridge.owner = self
        config.userContentController.add(bridge, name: "velthrain")
        let script = """
            if (location.href === '\(Self.endpoint.absoluteString)') {
                Object.defineProperty(window, 'VelthrainNative', {value(command) {
                    if (typeof command === 'string' && command.length <= 48)
                        window.webkit.messageHandlers.velthrain.postMessage(command)
                }})
            }
            """
        config.userContentController.addUserScript(WKUserScript(source: script,
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        game = WKWebView(frame: .zero, configuration: config)
        game.navigationDelegate = self
        game.isOpaque = false
        game.backgroundColor = ink
        game.underPageBackgroundColor = ink
        game.scrollView.bounces = false
        game.scrollView.contentInsetAdjustmentBehavior = .never
        game.allowsLinkPreview = false
        game.allowsBackForwardNavigationGestures = false
        let safe = view.safeAreaLayoutGuide
        for item in [game!, cover] {
            item.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(item)
            NSLayoutConstraint.activate([
                item.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
                item.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
                item.topAnchor.constraint(equalTo: safe.topAnchor),
                item.bottomAnchor.constraint(equalTo: safe.bottomAnchor)
            ])
        }
        cover.backgroundColor = ink
        sky.type = .radial
        sky.colors = [UIColor(red: 0.10, green: 0.25, blue: 0.32, alpha: 1).cgColor, ink.cgColor]
        sky.startPoint = CGPoint(x: 0.5, y: 0.40)
        sky.endPoint = CGPoint(x: 0.97, y: 0.96)
        cover.layer.addSublayer(sky)
        let crest = UIImageView(image: UIImage(named: "Crest"))
        crest.contentMode = .scaleAspectFit
        crest.layer.cornerRadius = 56
        crest.layer.borderWidth = 1
        crest.layer.borderColor = gold.withAlphaComponent(0.55).cgColor
        crest.clipsToBounds = true
        let title = UILabel()
        title.textColor = gold
        title.font = UIFont(name: "Georgia", size: 28)
        title.attributedText = NSAttributedString(string: "VELTHRAIN", attributes: [.kern: 3])
        title.adjustsFontSizeToFitWidth = true
        progress.progressTintColor = gold
        progress.trackTintColor = .white.withAlphaComponent(0.14)
        observation = game.observe(\.estimatedProgress, options: [.new]) { [weak self] web, _ in
            self?.progress.setProgress(Float(web.estimatedProgress), animated: !UIAccessibility.isReduceMotionEnabled)
        }
        message.textColor = UIColor(red: 0.77, green: 0.87, blue: 0.91, alpha: 1)
        message.textAlignment = .center
        message.font = UIFont.preferredFont(forTextStyle: .body)
        message.numberOfLines = 0
        var reconnect = UIButton.Configuration.filled()
        reconnect.baseBackgroundColor = gold
        reconnect.baseForegroundColor = ink
        reconnect.buttonSize = .large
        retry.configuration = reconnect
        retry.setTitle("Reconnect", for: .normal)
        retry.addTarget(self, action: #selector(connect), for: .touchUpInside)
        // Keep Reconnect reachable at large text sizes and on short landscape screens.
        let scroll = UIScrollView()
        scroll.translatesAutoresizingMaskIntoConstraints = false
        cover.addSubview(scroll)
        let stack = UIStackView(arrangedSubviews: [crest, title, progress, message, retry])
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 14
        stack.translatesAutoresizingMaskIntoConstraints = false
        scroll.addSubview(stack)
        let fit = scroll.contentLayoutGuide.heightAnchor.constraint(equalTo: scroll.frameLayoutGuide.heightAnchor)
        fit.priority = .defaultLow
        NSLayoutConstraint.activate([
            scroll.leadingAnchor.constraint(equalTo: cover.leadingAnchor),
            scroll.trailingAnchor.constraint(equalTo: cover.trailingAnchor),
            scroll.topAnchor.constraint(equalTo: cover.topAnchor),
            scroll.bottomAnchor.constraint(equalTo: cover.bottomAnchor),
            scroll.contentLayoutGuide.widthAnchor.constraint(equalTo: scroll.frameLayoutGuide.widthAnchor),
            scroll.contentLayoutGuide.heightAnchor.constraint(greaterThanOrEqualTo: scroll.frameLayoutGuide.heightAnchor),
            fit,
            stack.topAnchor.constraint(greaterThanOrEqualTo: scroll.contentLayoutGuide.topAnchor, constant: 12),
            stack.centerYAnchor.constraint(equalTo: scroll.contentLayoutGuide.centerYAnchor),
            stack.centerXAnchor.constraint(equalTo: scroll.contentLayoutGuide.centerXAnchor),
            stack.widthAnchor.constraint(lessThanOrEqualTo: scroll.frameLayoutGuide.widthAnchor, constant: -40),
            crest.widthAnchor.constraint(equalToConstant: 112),
            crest.heightAnchor.constraint(equalToConstant: 112),
            progress.widthAnchor.constraint(equalToConstant: 218)
        ])
        connect()
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        sky.frame = cover.bounds
    }

    fileprivate func receive(_ message: WKScriptMessage) {
        guard gameReady, message.webView === game, game.url == Self.endpoint, message.frameInfo.isMainFrame,
              message.frameInfo.request.url == Self.endpoint,
              let command = message.body as? String, command.utf8.count <= 48 else { return }
        if command == "sync" { syncSettings(); return }
        if let updated = settings.updating(from: command) {
            if updated != settings { settings = updated; settings.save() }
            return
        }
        guard cover.isHidden, presentedViewController == nil,
              view.window?.windowScene?.activationState == .foregroundActive else { return }
        if command == "settings" {
            let sheet = DeviceSheet(settings: settings) { [weak self] value in
                self?.settings = value
                value.save()
                self?.syncSettings()
            }
            present(UIHostingController(rootView: sheet), animated: true)
            return
        }
        let now = Date()
        guard settings.haptics, abs(now.timeIntervalSince(lastHaptic)) >= 0.12 else { return }
        switch command {
        case "cast": UIImpactFeedbackGenerator(style: .light).impactOccurred()
        case "hit": UIImpactFeedbackGenerator(style: .rigid).impactOccurred()
        case "hurt": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
        case "level": UINotificationFeedbackGenerator().notificationOccurred(.success)
        default: return
        }
        lastHaptic = now
    }

    private func syncSettings() {
        guard gameReady, game.url == Self.endpoint else { return }
        game.callAsyncJavaScript("""
            if (location.href === endpoint)
                window.dispatchEvent(new CustomEvent('dd-native-settings', {detail}))
            """, arguments: ["endpoint": Self.endpoint.absoluteString, "detail": [
                "quality": settings.quality, "volume": settings.volume, "haptics": settings.haptics
            ] as [String: Any]], in: nil, in: .page, completionHandler: nil)
    }

    @objc private func connect() {
        guard let navigation = game.load(URLRequest(url: Self.endpoint)) else { fail(); return }
        begin(navigation)
    }

    private func begin(_ navigation: WKNavigation) {
        timeout?.invalidate()
        current = navigation
        probing = false
        gameReady = false
        cover.isHidden = false
        game.accessibilityElementsHidden = true
        progress.progress = 0
        progress.isHidden = false
        message.text = "Entering the Ashen Vale…"
        retry.isHidden = true
        timeout = Timer.scheduledTimer(withTimeInterval: 35, repeats: false) { [weak self] _ in
            self?.fail("The realm took too long to respond.")
        }
    }

    private func fail(_ reason: String = "Check your connection and try again.") {
        current = nil
        probing = false
        gameReady = false
        timeout?.invalidate()
        cover.isHidden = false
        game.accessibilityElementsHidden = true
        progress.isHidden = true
        retry.isHidden = false
        message.text = reason
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        // Keep the game loaded and its bridge private when opening policy or contact links.
        if action.navigationType == .linkActivated, action.sourceFrame.isMainFrame,
           webView.url == Self.endpoint, let link = url, Self.externalLinks.contains(link.absoluteString) {
            decisionHandler(.cancel)
            UIApplication.shared.open(link) { [weak self] opened in
                guard !opened, let self else { return }
                let alert = UIAlertController(title: "No app can open this link.",
                                              message: link.absoluteString, preferredStyle: .alert)
                alert.addAction(UIAlertAction(title: "OK", style: .default))
                self.present(alert, animated: true)
            }
        } else if action.shouldPerformDownload && webView.url == Self.endpoint &&
            url?.absoluteString.hasPrefix("blob:https://relax.inspaired.tech/") == true {
            decisionHandler(.download)
        } else {
            decisionHandler(action.targetFrame?.isMainFrame == true && url == Self.endpoint ? .allow : .cancel)
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        let ok = (response.response as? HTTPURLResponse)?.statusCode == 200
        if !ok || response.response.url != Self.endpoint {
            fail("The realm is temporarily unavailable.")
            decisionHandler(.cancel)
        } else {
            decisionHandler(.allow)
        }
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        // Reload and language changes start from the web page, outside connect().
        guard webView === game, let navigation, current !== navigation else { return }
        begin(navigation)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard webView === game, let navigation, current === navigation, !probing else { return }
        probing = true
        awaitStartup(navigation)
    }

    private func awaitStartup(_ navigation: WKNavigation) {
        guard current === navigation, game.url == Self.endpoint else { return }
        game.evaluateJavaScript(Self.startupState) { [weak self] result, _ in
            guard let self, self.current === navigation, self.game.url == Self.endpoint else { return }
            let state = result as? String
            guard state == "ready" || state == "error" else {
                // A late callback cannot complete a newer navigation or reset its deadline.
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { [weak self] in
                    self?.awaitStartup(navigation)
                }
                return
            }
            self.timeout?.invalidate()
            self.current = nil
            self.probing = false
            self.gameReady = state == "ready"
            self.cover.isHidden = true
            self.game.accessibilityElementsHidden = false
            if self.gameReady { self.syncSettings() }
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if current === navigation { fail() }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError error: Error) {
        if current === navigation { fail() }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        fail("The game closed. Reopen to continue.")
    }

    // Private parties may export a return key via the native Files picker.
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        guard suggestedFilename.range(of: #"^Velthrain-[A-Z]{5}\.mage\.json$"#,
                                      options: .regularExpression) != nil,
              response.expectedContentLength <= 1024 else { completionHandler(nil); return }
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        do {
            try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: false)
            let file = dir.appendingPathComponent(suggestedFilename)
            transfers[ObjectIdentifier(download)] = file
            completionHandler(file)
        } catch { completionHandler(nil) }
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = transfers.removeValue(forKey: ObjectIdentifier(download)) else { return }
        // Move mode transfers the temporary item into a location chosen by this player.
        let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: false)
        picker.delegate = self
        pickers[ObjectIdentifier(picker)] = file
        present(picker, animated: true)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if let file = transfers.removeValue(forKey: ObjectIdentifier(download)) {
            try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
        }
    }

    private var pickers: [ObjectIdentifier: URL] = [:]
}

extension GameController: UIDocumentPickerDelegate {
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        if let file = pickers.removeValue(forKey: ObjectIdentifier(controller)) {
            try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
        }
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        documentPickerWasCancelled(controller)
    }
}
