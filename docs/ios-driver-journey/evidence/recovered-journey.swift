import XCTest
final class DriverJourneyTests:XCTestCase {
 func visible(_ e:XCUIElement,_ app:XCUIApplication){for _ in 0..<14 {if e.isHittable{return};app.scrollViews.allElementsBoundByIndex.first(where: {$0.frame.height > 300 && $0.frame.minY < 300})!.swipeUp()}}
 func testUploadRetryAndComplete() throws {
  continueAfterFailure=false
  let app=XCUIApplication(bundleIdentifier:"host.exp.Exponent");app.activate()
  app.otherElements["Profile"].tap();let sync=app.buttons["Synchronise pending records"];visible(sync,app);sync.tap();sleep(2)
  sync.tap();sleep(2)
  XCTAssertTrue(app.staticTexts.matching(NSPredicate(format:"label CONTAINS '1 pending records verified'")).firstMatch.exists)
  app.otherElements["Deliveries"].tap();sleep(1);let next=app.buttons["Record supply and photo"];visible(next,app);next.tap();sleep(1)
  let cont=app.buttons["Continue delivery"];visible(cont,app);cont.tap();visible(next,app);next.tap();sleep(1)
  let handover=app.switches["All items physically handed over"];visible(handover,app);handover.tap()
  let complete=app.buttons["Complete Refill"];visible(complete,app);complete.tap();sleep(2)
  print("NATIVE_TREE\n"+app.debugDescription)
  let shot=XCTAttachment(screenshot:app.screenshot());shot.name="completed-refill";shot.lifetime = .keepAlways;add(shot)
  XCTAssertTrue(app.staticTexts.matching(NSPredicate(format:"label CONTAINS 'Delivery completed'")).firstMatch.exists)
 }
}
