import XCTest
final class DriverJourneyTests:XCTestCase {
 func visible(_ e:XCUIElement,_ app:XCUIApplication){for _ in 0..<16 {if e.isHittable{return};let scroll=app.scrollViews.allElementsBoundByIndex.first(where: {$0.frame.height > 300 && $0.frame.minY < 300})!;if e.exists && e.frame.minY < 128 {scroll.swipeDown()}else{scroll.swipeUp()}}}
 func tap(_ label:String,_ app:XCUIApplication){let e=app.buttons[label];XCTAssertTrue(e.waitForExistence(timeout:8),label);visible(e,app);e.tap()}
 func shot(_ name:String,_ app:XCUIApplication){let s=XCTAttachment(screenshot:app.screenshot());s.name=name;s.lifetime = .keepAlways;add(s)}
 func testFreshPaidRefillAcceptThroughCompletion() throws {
  continueAfterFailure=false
  let app=XCUIApplication(bundleIdentifier:"host.exp.Exponent");app.activate()
  tap("Accept order",app);sleep(1);shot("accepted-order",app)
  let check=app.switches["I checked the load for this order"];visible(check,app);check.tap();tap("Start delivery",app);sleep(1)
  tap("Continue delivery",app);tap("I’ve arrived",app);sleep(1);tap("Record supply and photo",app)
  let dispensing=app.buttons.matching(NSPredicate(format:"label BEGINSWITH 'Record dispensing'")).firstMatch;visible(dispensing,app);dispensing.tap()
  let meter=app.textFields.matching(NSPredicate(format:"label BEGINSWITH 'New cumulative meter reading'")).firstMatch;meter.tap();meter.typeText(String(repeating:XCUIKeyboardKey.delete.rawValue,count:10));for c in "106000" {meter.typeText(String(c));usleep(150000)};XCTAssertEqual(meter.value as? String,"106000")
  app.switches.matching(NSPredicate(format:"label BEGINSWITH 'I physically dispensed'")).firstMatch.tap();tap("Continue",app);sleep(2)
  let handover=app.switches["All items physically handed over"];visible(handover,app);handover.tap();tap("Complete Refill",app);sleep(1)
  XCTAssertTrue(app.staticTexts.matching(NSPredicate(format:"label CONTAINS 'Upload an authorised proof photo'")).firstMatch.exists);shot("missing-photo-blocked",app)
  let description=app.textFields["Proof description, required"];visible(description,app);description.tap();for c in "Refill" {description.typeText(String(c));usleep(150000)};XCTAssertEqual((description.value as? String)?.lowercased(),"refill")
  let consent=app.switches["Customer consented to delivery photo"];visible(consent,app);consent.tap();tap("Choose approved photo from Gallery",app)
  let spring=XCUIApplication(bundleIdentifier:"com.apple.springboard");if spring.buttons["Allow Full Access"].waitForExistence(timeout:2){spring.buttons["Allow Full Access"].tap()}
  let photo=app.images.matching(NSPredicate(format:"label BEGINSWITH 'Photo, 25 November'")).firstMatch;XCTAssertTrue(photo.waitForExistence(timeout:8));photo.coordinate(withNormalizedOffset:CGVector(dx:0.5,dy:0.5)).tap()
  XCTAssertTrue(app.buttons["Take another proof photo"].waitForExistence(timeout:8));tap("Synchronise Encrypted Proof",app);sleep(2)
  XCTAssertTrue(app.staticTexts.matching(NSPredicate(format:"label CONTAINS 'Pending Sync. Connection'")).firstMatch.exists);shot("temporary-upload-failure",app)
  tap("Synchronise Encrypted Proof",app);sleep(2);XCTAssertTrue(app.staticTexts.matching(NSPredicate(format:"label CONTAINS '1 pending records verified'")).firstMatch.exists)
  tap("Complete Refill",app);sleep(2);XCTAssertTrue(app.staticTexts.matching(NSPredicate(format:"label CONTAINS 'Delivery completed'")).firstMatch.exists);XCTAssertTrue(app.buttons["Back to Orders"].exists);XCTAssertFalse(app.staticTexts.matching(NSPredicate(format:"label CONTAINS 'Pickup and delivery are still separate'")).firstMatch.exists);shot("delivered-refill",app);print("NATIVE_FINAL_TREE\n"+app.debugDescription)
 }
}
