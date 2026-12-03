import PDFKit
let url = URL(fileURLWithPath: CommandLine.arguments[1])
guard let doc = PDFDocument(url: url) else { print("cannot open"); exit(1) }
print("PAGES \(doc.pageCount)")
for i in 0..<doc.pageCount { if let p = doc.page(at: i) { print("=== PAGE \(i+1)"); print(p.string ?? "") } }
