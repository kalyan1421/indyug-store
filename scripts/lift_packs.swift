// Step 1 of 2 for the product page's pack pictures (step 2: scripts/make_packs.py). macOS only.
// Finds the pack in each studio photo with Apple's Vision framework and writes its soft mask as <name>.png.
//     swift scripts/lift_packs.swift <mask-dir> <photo.png> ...
import Vision
import CoreImage
import AppKit

let outDir = CommandLine.arguments[1]
let context = CIContext()
for path in CommandLine.arguments.dropFirst(2) {
    let url = URL(fileURLWithPath: path)
    let handler = VNImageRequestHandler(url: url)
    let request = VNGenerateForegroundInstanceMaskRequest()
    do {
        try handler.perform([request])
        guard let found = request.results?.first else { print("no subject:", path); continue }
        let mask = CIImage(cvPixelBuffer: try found.generateScaledMaskForImage(forInstances: found.allInstances, from: handler))
        let target = URL(fileURLWithPath: "\(outDir)/\(url.deletingPathExtension().lastPathComponent).png")
        try context.writePNGRepresentation(of: mask, to: target, format: .L8, colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)
        print("lifted", target.lastPathComponent)
    } catch { print("failed:", path, error) }
}
