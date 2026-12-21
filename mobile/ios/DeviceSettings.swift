import Foundation
import SwiftUI

struct DeviceSettings: Codable, Equatable {
    static let qualitySteps = [0.75, 1.0, 1.25, 2.0]
    private static let key = "deviceSettings"
    var quality = 1.0
    var volume = 0.45
    var haptics = true

    private var valid: Bool { Self.qualitySteps.contains(quality) && (0...1).contains(volume) }

    static func load() -> Self {
        guard let data = UserDefaults.standard.data(forKey: key),
              let saved = try? JSONDecoder().decode(Self.self, from: data), saved.valid else {
            return Self()
        }
        return saved
    }

    func save() {
        guard valid, let data = try? JSONEncoder().encode(self) else { return }
        UserDefaults.standard.set(data, forKey: Self.key)
    }

    // Only the native sheet can change the haptics toggle.
    func updating(from command: String) -> Self? {
        let fields = command.split(separator: ":", omittingEmptySubsequences: false)
        guard fields.count == 3, fields[0] == "prefs",
              fields.dropFirst().allSatisfy({ field in field.allSatisfy { "0123456789.".contains($0) } }),
              let q = Double(fields[1]), let v = Double(fields[2]) else { return nil }
        let result = Self(quality: q, volume: v, haptics: haptics)
        return result.valid ? result : nil
    }
}

struct DeviceSheet: View {
    @State var settings: DeviceSettings
    var apply: (DeviceSettings) -> Void
    @Environment(\.dismiss) private var dismiss
    private let gold = Color(red: 0.894, green: 0.765, blue: 0.518)

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Picker("Graphics", selection: $settings.quality) {
                        ForEach(Array(DeviceSettings.qualitySteps.enumerated()), id: \.offset) { i, step in
                            Text(["Low", "Balanced", "High", "Ultra"][i]).tag(step)
                        }
                    }
                    VStack {
                        LabeledContent("Game volume", value: settings.volume.formatted(.percent))
                        Slider(value: $settings.volume, in: 0...1, step: 0.01)
                            .accessibilityLabel("Game volume")
                            .accessibilityValue(settings.volume.formatted(.percent))
                    }.padding(.vertical, 6)
                    Toggle("Combat haptics", isOn: $settings.haptics)
                } header: {
                    HStack(spacing: 10) {
                        Image("Crest").resizable().frame(width: 40, height: 40)
                            .clipShape(Circle()).accessibilityHidden(true)
                        Text("Dark Dance").font(.system(.title3, design: .serif)).tracking(2)
                    }.foregroundStyle(gold)
                } footer: {
                    Text("Choose Low for longer battery life. Combat haptics respond to spells, hits and level ups on supported devices.")
                }
                .listRowBackground(Color(red: 0.064, green: 0.131, blue: 0.171))
            }
            .scrollContentBackground(.hidden)
            .background(LinearGradient(colors: [Color(red: 0.08, green: 0.18, blue: 0.23), .black],
                                       startPoint: .top, endPoint: .bottom))
            .navigationTitle("Device settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Apply") { apply(settings); dismiss() }
                }
            }
        }
        .tint(gold)
        .preferredColorScheme(.dark)
    }
}
