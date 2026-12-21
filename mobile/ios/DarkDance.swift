import UIKit
import WebKit

@main
final class DanceApp: UIResponder, UIApplicationDelegate {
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

final class GameController: UIViewController, WKNavigationDelegate, WKDownloadDelegate {
    private static let endpoint = URL(string: "https://relax.inspaired.tech/dark-dance/")!
    private let ink = UIColor(red: 0.027, green: 0.063, blue: 0.090, alpha: 1)
    private let gold = UIColor(red: 0.894, green: 0.765, blue: 0.518, alpha: 1)
    private let cover = UIView()
    private let message = UILabel()
    private let retry = UIButton(type: .system)
    private var game: WKWebView!
    private var current: WKNavigation?
    private var timeout: Timer?
    private var transfers: [ObjectIdentifier: URL] = [:]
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
        config.applicationNameForUserAgent = "DarkDanceiOS/0.10"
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
        let crest = UIImageView(image: UIImage(named: "Crest"))
        crest.contentMode = .scaleAspectFit
        let title = UILabel()
        title.textColor = gold
        title.font = UIFont(name: "Georgia", size: 25)
        title.attributedText = NSAttributedString(string: "DARK DANCE", attributes: [.kern: 3])
        message.textColor = UIColor(white: 0.84, alpha: 1)
        message.textAlignment = .center
        message.font = UIFont.preferredFont(forTextStyle: .body)
        message.numberOfLines = 0
        retry.tintColor = gold
        retry.setTitle("Reconnect", for: .normal)
        retry.addTarget(self, action: #selector(connect), for: .touchUpInside)
        let stack = UIStackView(arrangedSubviews: [crest, title, message, retry])
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 12
        stack.translatesAutoresizingMaskIntoConstraints = false
        cover.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.centerXAnchor.constraint(equalTo: cover.centerXAnchor),
            stack.centerYAnchor.constraint(equalTo: cover.centerYAnchor),
            stack.widthAnchor.constraint(lessThanOrEqualTo: cover.widthAnchor, constant: -40),
            crest.widthAnchor.constraint(equalToConstant: 92),
            crest.heightAnchor.constraint(equalToConstant: 92),
            retry.heightAnchor.constraint(greaterThanOrEqualToConstant: 44)
        ])
        connect()
    }

    @objc private func connect() {
        timeout?.invalidate()
        cover.isHidden = false
        message.text = "Entering the Ashen Vale…"
        retry.isHidden = true
        timeout = Timer.scheduledTimer(withTimeInterval: 35, repeats: false) { [weak self] _ in
            self?.fail("The realm took too long to respond.")
        }
        current = game.load(URLRequest(url: Self.endpoint))
    }

    private func fail(_ reason: String = "Check your connection and try again.") {
        current = nil
        timeout?.invalidate()
        cover.isHidden = false
        retry.isHidden = false
        message.text = reason
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        if action.shouldPerformDownload && webView.url == Self.endpoint &&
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

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard current === navigation else { return }
        game.evaluateJavaScript("!!document.querySelector('#panel button, #play:not([hidden])')") { [weak self] result, _ in
            guard let self, self.current === navigation else { return }
            self.timeout?.invalidate()
            if result as? Bool == true {
                self.current = nil
                self.cover.isHidden = true
            } else {
                self.fail("The game could not start. Check your connection and try again.")
            }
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
        guard suggestedFilename.range(of: #"^Dark-Dance-[A-Z]{5}\.mage\.json$"#,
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
