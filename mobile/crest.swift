// Original game crest. Run "swift crest.swift" in mobile/ on a Mac to regenerate.
import Foundation
import CoreGraphics
import ImageIO

let rgb = CGColorSpaceCreateDeviceRGB()
func color(_ n: Int, _ a: Double = 1) -> CGColor {
    CGColor(red: Double(n >> 16) / 255, green: Double((n >> 8) & 255) / 255, blue: Double(n & 255) / 255, alpha: a)
}
let size = 2048
let c = CGContext(data:nil,width:size,height:size,bitsPerComponent:8,bytesPerRow:0,space:rgb,bitmapInfo:CGImageAlphaInfo.noneSkipLast.rawValue)!
c.translateBy(x: 1024, y: 1024)
c.scaleBy(x: 2, y: 2)
let gold = [0x563419,0xf5c275,0x966437,0xffd998,0xfffada,0xdfa658,0x9b622f]
func gradient(_ colors: [Int]) -> CGGradient {
    CGGradient(colorsSpace:rgb, colors:colors.map { color($0) } as CFArray, locations:nil)!
}
func fill(_ colors:[Int], _ d:Double) {
    c.saveGState()
    c.clip()
    c.drawLinearGradient(gradient(colors),start:CGPoint(x:d * 0.3,y:-d),end:CGPoint(x: -d * 0.3,y:d),options:[.drawsBeforeStartLocation, .drawsAfterEndLocation])
    c.restoreGState()
}
func glow(_ n:Int, _ r:Double, _ a:Double, _ center: CGPoint = .zero) {
    let g=CGGradient(colorsSpace:rgb,colors:[color(n,a),color(n,0)] as CFArray,locations:nil)!
    c.drawRadialGradient(g,startCenter:center,startRadius:0,endCenter:center,endRadius:r,options:[])
}
func point(_ angle:Double,_ radius:Double) -> CGPoint {
    CGPoint(x:radius * sin(angle),y:radius * cos(angle))
}
func path(_ p:[CGPoint]) {
    c.beginPath()
    c.addLines(between:p)
    c.closePath()
}
func disk(_ r: Double) -> CGRect {
    CGRect(x:-r,y:-r,width:r*2,height:r*2)
}
func band(_ r: Double, _ w: Double) {
    c.addEllipse(in:disk(r))
    c.setLineWidth(w)
    c.replacePathWithStrokedPath()
    fill(gold,r)
}
c.setFillColor(color(0x040a10))
c.fill(disk(512))
glow(0x315568,640,0.72,CGPoint(x:-110,y:95))
glow(0x226074,490,0.88)
var seed:UInt64 = 3119
func rand() -> Double {
    seed = seed &* 6364136223846793005 &+ 13
    return Double(seed >> 40)/16777216
}
for _ in 0..<2900 {
    let p=point(rand() * .pi * 2, sqrt(rand()) * 682)
    c.setFillColor(color(0xbde9ef,rand() * 0.52))
    let r = 0.3 + pow(rand(),6) * 2.9
    c.fillEllipse(in: CGRect(x:p.x,y:p.y,width:2*r,height:2*r))
}
for i in 0..<72 {
    let wide=i%6 == 0
    c.rotate(by: .pi / 36)
    path([CGPoint(x:wide ? -6:-2,y:374),CGPoint(x:0,y:wide ? 425:390),CGPoint(x:wide ? 6:2,y:374)])
    c.setFillColor(color(0xedbc74,wide ? 0.8:0.53))
    c.fillPath()
}
band(365,4)
band(337,2.4)
c.setFillColor(color(0x021221,0.8))
c.fillEllipse(in:disk(335))
glow(0x15bdd8,324,0.64)
for i in 0..<8 {
    c.rotate(by:.pi/4)
    if i % 2 == 0 {
        c.setStrokeColor(color(0xffdc94,0.48))
        c.setLineWidth(4)
        c.addArc(center:.zero,radius:290,startAngle:.pi/2-0.42,endAngle:.pi/2+0.42,clockwise:false)
        c.strokePath()
    }
    for x:CGFloat in [-18,18] {
        path([.init(x:x,y:272),.init(x:x+5,y:282),.init(x:x,y:292),.init(x:x-5,y:282)])
        c.setFillColor(color(0xedc689))
        c.fillPath()
    }
}
// Crescent with a bronze inner lip.
c.beginPath()
c.move(to:CGPoint(x:-224,y:207))
c.addCurve(to: CGPoint(x:224,y:207),control1:CGPoint(x:-635,y:-470),control2:CGPoint(x:635,y:-470))
c.addCurve(to: CGPoint(x:-224,y:207),control1:CGPoint(x:470,y:-370),control2:CGPoint(x:-470,y:-370))
c.closePath()
fill(gold,306)
let radii:[Double] = [403,216,292,190,396,190,292,216]
for i in 0..<8 {
    let a=Double(i) * .pi / 4
    let tip=point(a,radii[i]), base=point(a,41)
    let left=point(a - .pi/8,97), right=point(a + .pi/8,97)
    path([left,tip,right,base])
    c.setStrokeColor(color(0x301b10))
    c.setLineWidth(9)
    c.strokePath()
    path([left,tip,base])
    fill([0xd29642,0xfffada,0xd19340,0xffedb5],275)
    path([right,tip,base])
    fill([0x845322,0x9d5a28,0xffdf8c,0x9e5930,0x4d3021],275)
    path([left,tip,right,base])
    c.setStrokeColor(color(0xf5d789,0.84))
    c.setLineWidth(2.5)
    c.strokePath()
}
func diamond(_ x:Double,_ y:Double){
    path([.init(x:0,y:y),.init(x:x,y:0),.init(x:0,y:-y),.init(x:-x,y:0)])
}
diamond(86,178)
fill(gold,170)
diamond(74,154)
fill([0x0c2438,0x1d3140,0x06121e],144)
glow(0x00e2ff,160,0.43)
diamond(61,131)
fill([0x1593d4,0x81edff,0xffffef],127)
path([.init(x:0,y:131), .init(x:61,y:0),.init(x:0,y:-131)])
fill([0x03569b,0x22daef,0x027ea9],131)
diamond(32,98)
fill([0x66eeff,0xffffff,0x9fe4f9],97)
glow(0xb4ffff,58,0.95)
glow(0xffde81,68,0.66,CGPoint(x:0,y:371))
let master=c.makeImage()!
// The store requires a 32-bit RGBA export. The Apple launcher icons
// retain their original opaque RGB representation.
let play = CommandLine.arguments.contains("--play")
let folder = play ? "../mobile-builds/store-drafts" : "icons"
try FileManager.default.createDirectory(atPath:folder,withIntermediateDirectories:true)
let sizes = play ? [512] : [1024,512,192,180]
for n in sizes {
    let alpha: CGImageAlphaInfo = play ? .premultipliedLast : .noneSkipLast
    let out=CGContext(data:nil,width:n,height:n,bitsPerComponent:8,bytesPerRow:0,space:rgb,bitmapInfo:alpha.rawValue)!
    out.interpolationQuality = .high
    out.draw(master,in:CGRect(x:0,y:0,width:n,height:n))
    let url = URL(fileURLWithPath:folder).appendingPathComponent("crest-\(n).png")
    let png=CGImageDestinationCreateWithURL(url as CFURL,"public.png" as CFString,1,nil)!
    CGImageDestinationAddImage(png,out.makeImage()!,nil)
    precondition(CGImageDestinationFinalize(png))
}
