// Editor shell. The page renders inside an iframe (like #sqs-site-frame), so
// media queries see the preview width. All gestures write to the model only
// on commit; during a gesture we change inline styles and editor layers.
import './shortcuts-sheet.js'; // first: while its sheet is open no key reaches the editor's own listeners
import { soloVideos } from './video-solo.js';
import { holdFree, freeHeld } from './drag-free.js';
import { openFrameView } from './video-frame.js';
import { bindTrimRows } from './video-trim.js';
import { startRates, startRate } from './video-start-speed.js';
import { SHADOW_LIMITS } from './shadow-rows.js';
import { escapeHtml, DIVIDER_WIDTHS, DIVIDER_HEIGHTS, artDefaults, bindVideoPlayer, watchShapeRects, rectPath, cornerFor, shapeFill, phoneOwn, FOLLOW_DESKTOP, setLiveView, ruleForget, quoteOf, newsletterOf, PHONE_HEIGHTS, phoneHeightAt, phoneHeightOf } from './render.js';
import { embedPlayer } from './embed-players.js';
import { imageShapeById } from './image-shapes.js';
import { renewIds, copySectionIds } from './block-ids.js';
import { bindMeasureGaps } from './measure-gaps.js'; import { heldGap, clearGap, newSectionAreas, dressLike, NEW_SECTION_LABEL } from './drop-new-section.js';
import { holdsTextOpen, liftWithText } from './text-shrink.js';
import { dragAxis } from './drag-axis.js';
import { showSpacing, clearSpacing } from './drag-spacing.js';
import { duplicateGroup } from './group-dup.js';
import { isBesideKey, besideArea, boxOf } from './duplicate-beside.js'; import { bindTidy, tidy } from './tidy-section.js';
import { showSizeBadge, clearSizeBadge, flashSizeBadge, keyPlaceRegion } from './gesture-badge.js';
import { markClipboard, readClip, writeClip } from './block-clip.js';
import { clipHistory, earlierMenuHtml, hasEarlier } from './clip-history.js';
import { runPropsKey, sayProps, PROPS_NOTES } from './props-keys.js';
import { keepClip, clipLost, probeClip, isBlobClip, drawLostVideo, lostWords } from './video-lost.js';
import { copyDesign, pasteDesign, takesDesign, designNote, isDesignPasteKey } from './design-clip.js';
import { removeSelection } from './block-cut.js'; import { blockTrash, placeBack } from './block-trash.js';
import { undoToast } from './undo-toast.js';
import { failLine } from './fail-line.js';
import { revertBlock, revertable } from './block-revert.js';
import { isPlaceKey, PLACE_STEP } from './paste-place.js';
import { isLockKey, anyLocked, toggleLocked, lockHeldKey, blocksStack, dragIds, sayLocked, phoneMoveHeld, LOCK_ICON, LOCK_NOTE } from './block-lock.js';
import { setSectionOf, toggleSectionLock, SECTION_LOCK_NOTE } from './section-lock.js';
import { openImageEditor } from './image-editor.js';
import { copyEffect, effectClipMenuHtml, liveEffectTiles, pastedEffect } from './effect-panel.js';
import { EFFECTS, IMAGE_EFFECT_SCRIPT, effectData, effectDefaults, isEffectDefault, paintEffectTiles, shuffleEffect } from './image-effects.js';
import { bindPreviewScripts } from './preview-scripts.js';
import { socialLook, ACCORDION_STYLES, ACCORDION_ICON, ACCORDION_LINE, ACCORDION_PAD, ACCORDION_WIDTH, BLEND_MODES, renderPage, renderFooter, renderSection, renderHeader, headerTheme, HEADER_SCRIPT, MAP_SCRIPT, exportHtmlFile, LAST_LINE, COLS, DESIGN_DEFAULTS, STROKE_PX, designBag, designFor, ACCORDION_DESCRIPTION, ACCORDION_SCRIPT, stackAxes, kidSize, kidSizeKey, DEFAULT_SOCIAL, socialUrl, splitSocialLinks, mapOf, MAP_ZOOMS, pageDescription } from './render.js';
import * as fmt from './text-format.js';
import { splitHtml, joinHtml, isSplitKey, isJoinKey } from './text-split.js'; import { STYLE_KEYS, styleKey, styleName, styleHtml } from './group-text-style.js';
import { fitSummaryWalls } from './summary-tile.js';
import { fitScaledText } from './scaled-text.js';
import { bindPaletteCopy } from './palette-copy.js';
import { autoList } from './text-autolist.js';
import { typeMark, markUndo, typePlain } from './text-inlinemark.js';
import { smartType, smartUndo, smartPunctOn, setSmartPunct } from './text-smartpunct.js';
import { LINK_ENDINGS } from './link-endings.js';
import { cleanPaste, insertPaste, linkPaste, notePlainPaste, plainPaste } from './paste.js'; import { bindTextPaste } from './text-paste.js';
import { toolbarItems, toolbarHtml, toolbarPosition, besidePhone, groupToolbarHtml } from './toolbar.js'; import { sizeOfArea } from './toolbar-size.js';
import { distributeAreas, matchAreas } from './group-distribute.js';
import { centerAreas } from './section-center.js';
import { markGridAria, cellLabel, gridName } from './grid-aria.js';
import { kindName, STANDINS } from './block-kind.js';
import { heldStack, showSlot, clearSlot, fitStack } from './stack-drag.js';
import { dropCell, placeArea } from './picture-drop.js';
import { isViewHideAct, markViewHidden } from './section-view-hide.js';
import { swapAreas } from './group-swap.js';
import { copySectionStyle, pasteSectionStyle } from './section-style-copy.js';
import { bindSectionMulti } from './section-multi.js';
import { markHiddenSection } from './section-hide.js'; import { bindShowGrid, boldNumbers, gridShown, isGridKey, numberPressed, paintNumbers } from './grid-toggle.js'; import { pressGuide } from './grid-guides.js'; import { bindGapDrag } from './gap-drag.js'; import { bindShowHidden, isHiddenKey } from './hidden-show.js'; import { bindChanges } from './changes-view.js';
import { overlayColorOf, writeOverlayColor, writeOverlayOpacity, wireBgFocal } from './section-bg-look.js';
import { newSectionGradient, roleCss, stopRole, defaultStop, wireBgGradient } from './section-bg-gradient.js';
import { wireBgSlides } from './section-bg-slides.js';
import { bindDarkMode, darkKeys } from './ss-dark-mode.js';
import { wireBgKenBurns } from './section-bg-kenburns.js';
import { patternColorOf, writePatternColor, wireBgPattern } from './section-bg-pattern.js';
import { footerEditing, FOOTER_ACTS, isFooterSection, sectionEditable, drawFooter, bindFooterEdit } from './footer-edit.js';
import { bindFooterSections, footerSectionAct } from './footer-sections.js';
import { animatedBlocks } from './section-anims.js';
import { sectionChromeHtml, EMPTY_PAGE_HTML, sectionChromeLayout, chromeInside, sectionSheetTop, SHEET_LEAST, sectionPanelTop, sectionPanelHtml, sectionPanelScrolled, sectionPanelReopenScroll, PANEL_BAND_CLOSES_AT, layoutsOpenTop, sectionActValue, wireRowFit } from './section-chrome.js';
const showActValue = (input, s) => { const v = input.dataset.act === 'rows' ? String(s.rows[bp]) : input.type === 'text' && sectionActValue(s, input.dataset.act); if (typeof v === 'string') input.value = v; };
// A typed number (ours, scout 9): a comma is a decimal point, as a Norwegian or German author types it ("1,5" is 1.5), except
// before exactly three digits, where it marks thousands ("1,200" is 1200), as the editor's other number boxes read it.
const typedNumber = (v) => parseFloat(String(v).trim().replace(/,(?=\d{3}(?!\d))/g, '').replace(',', '.'));
// Words under a typed box that was held to its range or refused (ours, scout 9), in the editor's field-error style
// (.bp-au-err, as Audio's and Edit Image's errors): "Page Width is at most 3000 px; set to 3000." The panel's next drawing
// takes them away. The line sits in the flow under the box's row, so it covers nothing.
function sayUnder(box, text) {
  const row = box?.isConnected && (box.closest('.sp-row, .ss-slide, .ss-hex, .ss-fline, .bp-sp-range, .bp-trow, .bp-sp-corner, .bp-sp-four') || box);
  if (!row) return;
  if (row.nextElementSibling?.classList.contains('typed-say')) row.nextElementSibling.remove();
  const id = `fe-typed-say-${box.dataset.act || box.dataset.ssSet || box.getAttribute('aria-label') || 'box'}`.replace(/[^\w-]/g, '-');
  row.insertAdjacentHTML('afterend', `<p class="bp-au-err typed-say" id="${id}" role="alert">${escapeHtml(text)}</p>`);
  box.setAttribute('aria-describedby', id);
}
import { sectionFolds } from './section-fold.js';
import { stepSections, placeWords, viewSection } from './step-where.js';
import { sectionMix, applyLayout, fitLayout, layoutsPanelHtml, layoutHeld, layoutsPickTop, sectionLook, layoutTheme, layoutShown, restep, words as blockWords } from './section-layouts.js';
import { artSeg, artShuffled, clampArt } from './section-art-rows.js';
import { copyHref, linkKind, linkSays, linkValue, loneWord, mailHref, phoneDigits, phoneHref } from './link-kinds.js';
import { activeOption, anchorClash, fitLinkPop, linkOpener, moveActive, pageLinkGroups, sectionAnchors, syncSuggest } from './link-suggest.js';
import { pageRoutes } from './page-list.js';
import { onLinkMenuKey } from './link-menu-keys.js';
import { lockStart } from './position-shape.js';
import { eventFormHref } from './calendar-link.js';
import { phoneOrder, resizedAhead, newBlockSlot, stoppedSlot, stoppedMove, followDesktopEdit, followNewBlock, closeUp, phoneOverlaps, restackFromDesktop, bornHere, keepsOwn, canRestack, showsRestack, asksToFollow, phoneSwapped } from './phone-order.js';
import { followPairs } from './phone-follow-pairs.js';
import { wasFinder } from './phone-rows-was.js';
import { hasId, hasItem, hasPickedId } from './group-has.js';
import { codeLines, gutterWidth } from './code-find.js'; // code-look.js, with the find bar's marks
import { tabArrows } from './tab-keys.js';
import { buttonStyleKeys } from './button-style-keys.js';
import { phoneCopies } from './export-srcset.js';
import { stepPreview } from './step-preview.js';
import { bindKeyLift } from './key-lift.js'; import { bindBlockNav } from './block-nav.js';
import { strokeArrows, choiceArrows, cornerFieldTab, backgroundKeys, bgKeysFresh, thickKeys } from './stroke-keys.js';
import { bindReadingOrder } from './reading-order.js';
import { blockKeyAction } from './block-keys.js'; import { tabStep, tabFrom } from './block-tab.js'; import { selectAllPick } from './select-all.js'; import { sameKind, selectKindLabel } from './select-kind.js';
import { zKeyStep, zEndOrder, groupArrange, arrangeEnds } from './z-keys.js'; import { keepLabel, labelOf, nameSteps, pushStep, showStepsAs, stepTimeAt, undoHistoryMenu } from './step-labels.js'; import { stepWords } from './step-words.js'; import { holdSel, keepSel, passSel, selMoved, textStepSel } from './undo-select.js';
import { CODE_STARTER, detectMode } from './code-detect.js';
import { foldRanges, foldRows, foldedLine, lineOf, foldsOf, fullOf, realOf, toggleFold, openFold, foldKey, foldAll, unfoldAll, dropFolds, adoptFolds, foldArrow, foldDelete, noteSelection, syncFolds, foldUndo, foldReplace, foldCopy, foldCut } from './code-fold.js';
import { mdWrap, mdLines as mdLinesEdit, mdHeading, mdState, mdEnter, mdBackspace, mdKey, mdHeadingKey, mdCode, mdFence, mdCodeKey, mdLinkIn, mdSetLink, mdPasteLink, mdPasteTable, mdAddDefinition, mdChangeLink, mdRemoveLink } from './markdown-edit.js';
import { mdShiftHeadings, mdHeadingShiftKey } from './md-heading-shift.js';
import { mdPasteRich } from './md-html-paste.js';
import { APPEAR_FROM, APPEAR_MS, APPEAR_EASE } from './quote-appear.js';
import { usedLinks } from './link-used.js';
import { FOCAL_SPOTS, markSpots } from './focal-presets.js';
import { anchorPopHtml, APPEAR, anchorText, blockPanelHtml, panelTabs, blockPanelPosition, CODE_MODES, CODE_PANEL_WIDTH, codeGuessHtml, codeModalHtml, embedModalHtml, mdModalHtml, mdLinkSummaryHtml, linkBoxHtml, shapePickerHtml, shapeColorHtml, mapStylesHtml, DESIGN_FIELDS, designText, designRange, PAD_PCT, linkPopoverHtml, linkPopoverPosition, pinPopoverHtml, pinRangeValue , blendValue, clipLength, clipMeta, dataUrlBytes, picSize } from './block-panel.js';
import { profileProblem, noteHtml, pastedLinks } from './social-profile.js';
import { soundcloudPlayer } from './soundcloud-block.js';
import { dialogOf, dialogHtml, fitDialogRows, DIALOG_DEFAULTS, chartOf, chartCsv, parseCsv, bindChartGridSort, bindChartPaletteList } from './dialogs.js';
import { bindLayersFilter } from './layers-filter.js';
import { rowWithWords } from './layers-words.js';
import { bindLayersFold } from './layers-fold.js';
import { bindFocusHover } from './focus-hover.js';
import { hitKeys } from './addsec-search.js';
import { bindLayersWalk } from './layers-walk.js';
import { convert, convertTargets, convertMenuHtml } from './convert-block.js';
import { addBlockMenuHtml, updateAddBlockSearch, addTileNames, layersPanelHtml, contextMenuHtml, arrangeMenuHtml, copyPropsMenuHtml, pastePropsMenuHtml, buttonStyleMenuHtml, keepLayersFocus, NO_PROPERTIES } from './menus.js';
import { textBarHtml, textBarPosition, textCaretLine } from './text-bar.js';
import './text-bar-fit.js'; // a text bar wider than its stage keeps one row and a More button (ours)
import { toggleStates, syncToggles } from './text-toggles.js';
import { blockCountHtml } from './text-count.js';
import { currentList, setListMarker, setListAccent, listMarkerCss } from './list-markers.js';
import { addSectionPanelHtml, blankSection } from './add-section.js'; import { templateSection, templateName } from './section-templates.js'; import { starterModel, starterListHtml } from './page-starters.js'; import { keepOwnStarter, removeOwnStarter } from './page-own-starters.js'; import { sectionTrash } from './section-trash.js'; import { loadOtherPages } from './page-sections.js';
import { savedSections, writeSaved, removeSavedKeep, restoreSaved, savedRename, savedSearch, savedTileKeys, mergeSaved, SAVED_FILE_MAX } from './saved-sections.js';
import { openSaveName } from './save-section-name.js'; import { sameName, replaceSaved, nextName } from './saved-replace.js'; import { openPositionBox, areaFrom, fieldsOf } from './block-position.js'; import { sectionOfBlocks } from './group-save.js';
import { SUB as SS_SUB, siteStylesHtml, stylePopoverHtml, stylePopoverPosition, packFontLinks, slideKey } from './site-styles.js';
import { cssTooBig } from './custom-css.js'; import { wireCssLint } from './css-lint.js';
import { bindCssPick } from './css-pick.js';
import { bindCodeExpand, expandRoot } from './code-expand.js';
import { bindSpacingGuide } from './ss-spacing-guide.js';
import { presetValues } from './ss-spacing-presets.js';
import { bindAnimPreview } from './ss-anim-preview.js';
import { TIERS, TIER_NAMES, CUSTOM_RADIUS, tierValues } from './button-tiers.js';
import { formOption, OPTION_RADIUS, FORM_KINDS, FORM_CUSTOM_RADIUS, formValues } from './form-rows.js';
import { formColor } from './form-colors.js';
import { customFontFaces, fontFileName, fontFileRefusal, fontListHtml, fontListKey, fontRowFocus, fontRowsHtml, fontListTop, recentFonts, watchFontRows } from './font-list.js';
import { ALL_FONT_PACKS, fontLink, siteStylesHead, siteFontFamily, fontPickerStyles, addCustomFont, removeCustomFont, baseSize, resolveSiteStyles, VARS as PALETTE_VARS, BASE_VARS, TYPE_DEFAULTS } from './site-style-packs.js'; import { scaled, scaleRatio } from './type-scale.js'; import { playSiteAnim, siteAnimStyle } from './site-anim.js'; import { bindAnimMarks } from './anim-badges.js'; import { packPreview, pickedStyles } from './pack-preview.js'; import { styleCompare } from './ss-compare.js'; import { styleChanges, changesHtml } from './ss-changes.js'; import { putBackStyle, putBackAll } from './ss-put-back.js'; import { blendPreview } from './blend-preview.js';
import { hslToRgb, rgbToHsl, rgbToHsv, hsvToRgb, hexToRgb, hueToRgb, clampByte, rgbToHslParts } from './color-math.js';
import { hintColor, parseColor, over as colourOver } from './text-hint-color.js';
import { dotPopHtml, dotPopTop, dotPopHeight, fromColor, paletteFromText, pickScreenColor, savedPalettes, swapEnds } from './site-palette.js';
import { harmonyPalette } from './palette-harmony.js';
import { lockedShuffle, toggleLock } from './palette-locks.js';
import { fixFor } from './palette-contrast.js';
import { colorFromText, namedColor, namedHex } from './color-names.js';
import { frameSeeAs } from './palette-cvd.js';
import { copyAsRows, bindCopyAs } from './block-copy-as.js';
import { bindImageHotspots } from './image-hotspots.js';
import { addRecentColor } from './color-recent.js';
import { bindChartSeriesColors } from './chart-color-pop.js'; import { colorsAfterEdit } from './chart-colors.js'; import { bindChartCellNumbers, cleanCell } from './chart-cell-numbers.js';
import { bindImageCompare } from './image-compare.js';
import { bindCompareHint, swingAt, SWING_MS } from './compare-hint.js';
import { palettesFromPixels } from './palette-from-image.js';
import { rowValue, copyThemeRows } from './theme-rows.js';
import { PRESETS as PALETTE_PRESETS } from './theme-rows-data.js';
import { demoModel } from './demo.js';
import { rowOn, ownOf, animPhoneOrder, TABS, REST, newAnimation, poseKey, typed, scrubbed, commas, defaultOf, playPreview, splitStep, holdPose, releasePose, playTile, playStage, bindTriggers, startPageMotion, stopPageMotion, PRESETS, customStart, staggerRows } from './animations.js';
import { animListHtml, animPickerHtml, animEditorHtml, animOptionValue, animOptionsHtml, animClipMenuHtml, animStaggerHtml, staggerOf, barAt, POSE_RANGE } from './anim-panel.js';
import { savedPresets, fromSaved } from './anim-presets.js';
import { tiltMax } from './anim-tilt.js';
import { repeatTyped } from './anim-loop-count.js'; import { waitOf } from './loop-wait.js'; import { slowedRow } from './anim-slowmo.js';
import { messageBox, cleanMessage } from './form-message.js';
import { showPostHtml } from './form-post-html.js';
import { releaseRaw, setRawHtml, watchRaw } from './raw-held.js';
import { safeUrl as linkSafe } from './markdown.js';
import { setRowName, bindAnimRename } from './anim-name.js';
import { standinPanelOf, PLAN_PARTS, planHeight } from './standin-panels.js';
import { tileOf } from './standin-tiles.js';
import { bindImageMagnify } from './image-magnify.js';
import { readAudioFile, bindAudioPlayers } from './audio-block.js';
import { bindTranscripts } from './audio-transcript.js';
import { wireMenuPatterns } from './menu-patterns.js';
import { scrollOf, scrollItems, wireScrolling, showHeldLink, SCROLL_ITEMS, waveIn } from './scrolling-panel.js';
import { MARQUEE_SCRIPT } from './marquee.js';
import { bindLightbox } from './lightbox.js'; import { bindLightboxZoom } from './lightbox-zoom.js'; import { bindLightboxMorph } from './lightbox-morph.js'; import { bindLightboxGallery } from './lightbox-gallery.js'; import { bindLightboxCaption } from './lightbox-caption.js'; import { downloadPicture } from './image-download.js'; import { needsAlt, bindAltHint } from './alt-hint.js';
import { recentBlocks } from './recent-blocks.js'; import { isPickUnder, pickUnder, blocksUnder, bindPickList } from './pick-under.js';
import { bindPictureDrop } from './picture-drop.js'; import { bindTextDrop } from './text-drop.js'; import { bindLinkDrop } from './link-drop.js'; import { bindSectionBgDrop } from './section-bg-drop.js'; import { heldAcross, clearAcross, landAcross, moveAcross, acrossKey, keyAreas } from './drag-across.js'; import { emptySpot, placeAtCell } from './dblclick-add.js'; import { startDrawAdd } from './draw-add.js'; import { dblClickAct, editTab, tabKey, firstControl } from './dblclick-edit.js'; import { bindAddBlockDrag } from './add-block-drag.js'; import { guardLeave } from './leave-guard.js'; import { bindAutoSave } from './auto-save.js'; import { regionKeys } from './region-keys.js';
import { watchSectionEscape, takeSectionEscape } from './section-escape.js';
import { bindHandleFit, fitArea } from './handle-fit.js';
import { stackGapValue, stackPadValue, kidSizeValue } from './stack-fields.js';
import { keepSectionInView, refocusChrome } from './section-moves.js';
import { bindSectionDrag } from './section-drag.js';
import { blockFind, isFindKey } from './find-blocks.js'; import { siteFind, takeFind } from './find-pages.js';
import { bindPageCheck } from './page-check.js';
import { bindAltList } from './alt-list.js';
import { selectWords } from './page-check-words.js';
import { revealChange } from './undo-reveal.js';
import { addOnly, onlyIn, ONLY_LABEL } from './phone-only.js';
import { holdPanelPaging } from './panel-keys.js';
import { scaleLinked, designTwin, poseTwin, scaleStep } from './scale-link.js';
import { bindRotateDial } from './rotate-dial.js';
import { gradientCss, gradAngle, newGradient, dialAngle } from './shape-gradient.js';
import { stopsOf, addStop, removeStop, moveStopAt } from './shape-gradient-stops.js';
import { readMoreValue } from './text-readmore.js';
import { countSecsValue } from './count-up.js';
import { calloutTitleValue } from './text-callout.js';
import { dupArea, pasteAreas, bindPasteGhost } from './paste-ghost.js';
import { colGapOf, textCols } from './text-columns.js';
import { blockMenuKeys } from './menu-keys.js'; import { sectionMenuHtml, cellShift, bindSectionPages } from './section-menu.js'; import { canSplit, splitAt, mergeNext } from './section-split.js';
import { copySectionLink } from './section-link-copy.js';
import { insertAfter, lockedParent, insertRows, removeRow, removeEmptyRows, emptyRows, rowBlocker, bindRowCount } from './row-insert.js';
import { sectionChromeKeys, isChromeKey, pickSection } from './chrome-keys.js';
import { bindSectionClip } from './section-clip.js';
import { bindQuickAdd, isQuickAddKey, quickAddSection } from './addsec-quick.js';
import { isViewKey, readPlace, givePlace } from './view-switch.js';
import { rowHandleKeys, markRowHandle } from './row-keys.js';
import { blockToolbarKeys, isBarKey } from './bar-keys.js';
import { bindShapeGridKeys } from './shape-grid-keys.js'; import { textBarKeys } from './text-bar-keys.js'; import { textMenuKeys } from './text-menu-keys.js'; import { textPreview } from './text-preview.js'; import { textListKey } from './text-list-keys.js';
import { bindPopupKeys } from './popup-keys.js';
import { addBlockMenuKeys } from './add-block-keys.js';
import { favBlocks, bindFavStars } from './block-favs.js';
import { ffTileKeys } from './ff-tile-keys.js';
import { drawBlankHint, bindBlankHint, pickPicture } from './blank-hint.js';
import { bindEmptyImageAdd } from './image-empty-add.js';
import { layoutsPanelKeys } from './layouts-keys.js';
import { hasOverrides, resetOverrides, pushOverrides, markPhoneLabels, markAnimLabels, phoneButtonHtml, PHONE_MENU_HTML, openPhoneMenu } from './phone-overrides.js';
import { NUMBER_BOUNDS } from './form-number.js';
import { siteZone, seedZone } from './form-timezone.js';
import { LIMIT_KEY } from './form-limit.js';
import { newField, changeFieldKind, writeFieldText, writeFieldSet, fieldBoxText, postOf, followOf, addFollow, deleteFollow, deleteOption, moveOption, optionMenuHtml, optionMenuAct, OPTION_MENU_LABELS, pasteOptions, formView, setFormView, bindPhonePrefix } from './form-fields.js';
import { setFields, pastedFields } from './form-field-sets.js';
import { fieldsFromText, previewHtml as pastePreviewHtml } from './form-paste-fields.js';
import { bindPreviewOutputs } from './preview-output-view.js';
import { bindPreviewDevice } from './preview-device.js';
import { bindPhoneWidth } from './phone-width.js'; import { bindDeskWidth } from './desk-width.js'; import { bindViewFit, DESK_MIN, windowFor } from './view-fit.js'; import { bindPhoneOrder } from './phone-numbers.js'; import { bindPhonePeek } from './phone-peek.js'; import { bindOptionPaste } from './option-paste.js'; import { bindLayersPoint } from './layers-point.js';
import './code-keys.js'; import './code-pairs.js'; import { routeHint } from './key-hints.js';
import { keyFor, keepView, viewToReopen } from './model-key.js'; import { keepDraft, clearDraft, draftBaseline, draftForSave, offerDraft } from './draft-keep.js'; import { keepVersion, dropOldestVersion, savesMenu, clockOf } from './save-versions.js'; import { keepUndo, keptUndo, keptBelow } from './undo-keep.js'; import { bindSaveConflict, revisionOf } from './save-conflict.js'; import { bindMarks, markRows, setMark } from './history-marks.js'; import { keepSiteFooter, withSiteFooter } from './site-footer.js';
import { askConfirm, closeConfirm, watchConfirmEscape } from './ss-confirm.js'; import { bindSsSheet } from './ss-sheet.js';
import { stashPictures, fillPictures, failOf } from './picture-store.js';
import { bindSsListKeys, ssRoving, ssFocusKeep, ssFocusBack } from './ss-list-keys.js'; import { styleSearch, bindStyleSearch } from './ss-search.js';
import { bindPageFile, fileName, saveFile } from './page-file.js'; import { pageMarkdown, markdownNote } from './export-markdown.js'; import { stylesFile, stylesFileInput, openStylesFile } from './styles-file.js'; import { bindPageName, tabTitle } from './page-rename.js'; import { bindChartGridKeys, bindChartGridMove, bindChartGridPaste, bindChartGridRemove, bindChartGridStats } from './chart-grid.js'; import { bindChartCsvFile, chartCsvInput } from './chart-csv-file.js'; import { bindChartTranspose } from './chart-transpose.js'; import { bindPageList, exportPages, isMade, pageHref, pageStatus, publishPages, unpublishedPages, takeMadeFocus } from './page-list.js'; import { bindPreviewLinks } from './preview-links.js'; import { exitBack } from './exit-back.js'; import { popBack } from './ss-pop-back.js'; import { bindPackKeys, focusPackTile, packRedraw } from './ss-pack-keys.js'; import { openPageSettings } from './page-settings.js'; import { readingStats } from './page-stats.js'; import { openCookieBanner } from './cookie-banner.js'; import { openPromoPopup, keepSitePromo, withSitePromo } from './promo-popup.js'; import { pageLang } from './page-seo.js'; import { pagePictures } from './page-icon.js'; import { bindExportSite, zipFiles, siteModels, writeSiteZip, siteExportNames } from './export-site.js'; import { writeOneFile } from './export-onefile.js'; import { bindExportDialog, bindExportResult } from './export-dialog.js'; import { checkBeforeExport, handShow, takeShow } from './export-check.js'; import { bindPrintSite } from './print-site.js'; import { exportFiles } from './export-pictures.js'; import { embedMedia, leftOutNote } from './export-media.js'; import { shrinkPictures, canvasRedraw, shrinkNote } from './export-shrink.js'; import { embedFonts, fontsNote } from './export-fonts.js'; import { bindSectionOutline, sectionName } from './section-outline.js'; import { bindSectionThumbs } from './section-thumbs.js'; import { bindSectionRename, sectionNameTag } from './section-name.js'; import { bindLayersRename } from './layers-rename.js'; import { bindCodeFile } from './code-file.js'; import { bindCodeChanges } from './code-changes.js'; import { drawPhoneEmpty, showAllOnMobile, bindPhoneEmpty, deskHow } from './phone-empty.js'; import { keep as keepPicked, give as givePicked, textPlace, textRange } from './preview-return.js';
import { openAnnouncementBar, keepSiteAnnouncement, withSiteAnnouncement } from './announcement-bar.js';
import { openHeaderFixed, keepSiteHeaderFixed, withSiteHeaderFixed } from './header-fixed.js';
import { openInfoBar, keepSiteInfo, withSiteInfo, infoSeed } from './info-bar.js';
import { bindPageMap } from './page-map.js';
import { bindReloadPlace, keepPlace, reopenPlace } from './reload-place.js';
import { openCodeInjection, keepSiteCode, withSiteCode } from './code-injection.js';
import { setIcon } from './button-icon.js';
import { bindLightboxGrid, gridCols, gridMove } from './lightbox-grid.js';
import { bindNotes, isNoteKey, setNote } from './block-notes.js';
import { bindViewMenu } from './view-menu.js';
import { bindBarFit } from './bar-fit.js';
import { setNoteDone } from './notes-done.js';
import { drawScheduleBadges, openScheduleBox, setSchedule } from './block-schedule.js';
import { bindLineStyle } from './line-style.js';
import { bindExportPreview } from './export-preview.js';
import { keepTint, tintOf, tintOfUrl } from './image-tint.js';
const $ = (id) => document.getElementById(id);
const frame = $('site-frame');
const panel = $('panel');
const stage = $('stage');

const centerLine = () => (1 + LAST_LINE[bp]) / 2; // the middle of the canvas: line 14, on phones line 6
// ?page=about edits that imported page (app/src/pages) instead of the demo, saved under its own key (keyFor).
const pageStart = async (name) => {
  try {
    if (!keyFor(name)) throw new Error('not a page name');
    return { header: demoModel().header, ...(await import(`./pages/${name}.js`)).PAGE };
  } catch {
    try { const kept = keyFor(name) && await fillPictures(JSON.parse(localStorage.getItem(keyFor(name)))); return kept?.sections ? { header: demoModel().header, ...kept } : null; } catch { return null; } // a page made in the Pages menu (page-list.js)
  }
};
let page = new URLSearchParams(location.search).get('page') || null;
const pageModel = page && await pageStart(page);
if (!pageModel) page = null; // an unknown or odd name edits the demo
const startModel = () => (page ? structuredClone(pageModel) : demoModel());
let savedBaseline = draftBaseline(window, keyFor(page));
const openedSave = { raw: savedBaseline.raw, rev: revisionOf(savedBaseline.revision) };
let model = withSiteHeaderFixed(withSiteInfo(withSitePromo(withSiteAnnouncement(withSiteFooter((await fillPictures(load(openedSave.raw))) ?? startModel())), page))); // and the Mobile Information Bar (info-bar.js) // the footer and the Announcement Bar (announcement-bar.js) as last saved on any page (site-footer.js); its pictures from the store (picture-store.js)
model = withSiteCode(model); // Code Injection's Site Header and Footer as last saved on any page (code-injection.js)
let savedJson = JSON.stringify(model);
let bp = 'desktop';
const previewOutputs = bindPreviewOutputs({ stage, frame, read: () => model, device: () => bp });
setLiveView(bp); // the frame draws Blur and Background color for the view it shows (render.js liveStyle)
let phonePeek = null; // the Desktop view's phone peek, bound below (phone-peek.js)
let sel = null; // { sid, bid }
let editing = null; // text edit session
let gesture = null; // move or resize session
let keyLift = null; // Space lifts the selection for keyboard moving, bound with the frame (key-lift.js)
// A press with nothing selected, not yet let go and not past the drag's 10 px: Add Section stays (CAP-U9FADE4D.json).
let pressFresh = false;
const undoStack = [];
const redoStack = [];
// A reload of the tab gives the newest undo and redo steps back while the page opens as the model they lead to (undo-keep.js).
const keepSteps = () => keepUndo(keyFor(page), () => ({ modelJson: JSON.stringify(model), stack: undoStack, redo: redoStack }));
// Each Undo and Redo that ran: an arrow key on a Scrolling block's range after one starts a step of its own (scrolling-panel.js).
let undoRuns = 0;
let stepsMade = 0; // every commit, so Autosave's wait starts again (auto-save.js)
let autoSave = null; // bound beside Save
let saveConflict = null; // Save asks first when another tab saved this page since (save-conflict.js), bound beside Save
// The 'Removed …' note with its Undo at the canvas's foot after a section or blocks go (undo-toast.js).
const removedNote = undoToast({ host: stage, top: () => [undoStack.length, undoStack.at(-1)], undo: () => { undo(); updateUi(); } });
window.addEventListener('keydown', removedNote.key, true);
// The failure line in the same spot (fail-line.js): Save or a file that failed says so on screen, not only in the inspector.
const failNote = failLine({ host: stage });
const notes = [];
let doc = null;
let win = null;

// ---------- storage ----------
function load(raw) {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
// The page as json, its pictures kept in the picture store and 'store:' references in its text (picture-store.js).
// 'ok', 'changed' if another writer intervened, or 'full' or 'blocked' as the browser said.
async function persist(json, write, afterWrite, drafts, ownsSave) {
  const out = await stashPictures(json, ownsSave);
  if (out.fail) return out.fail;
  try {
    return (await write(out.json, afterWrite, drafts)) ? 'ok' : 'changed';
  } catch (e) {
    return failOf(e);
  }
}

// ---------- model helpers ----------
// A page section, else a section of the site footer (footer-edit.js).
const S = (sid) => model.sections.find((s) => s.id === sid) || model.footer?.find((s) => s.id === sid);
let sectionOutline = null; // the top bar's Sections list (section-outline.js), drawn again on each update
let sectionMulti = null; // sections picked together with Shift (section-multi.js)
let pageMap = null; // the strip at the canvas's right edge (page-map.js), drawn again on each update, scroll and reflow
let pageCheck = null; // Check Page (page-check.js), drawn again on each update
let altList = null; // Alt Text (alt-list.js), drawn again on each update
// A block in the section, or a child of a stack there (picked from Layers, S3).
const B = (sid, bid) => { for (const b of S(sid).blocks) { if (b.id === bid) return b; const k = b.children?.find((c) => c.id === bid); if (k) return k; } return undefined; };
// The section holding a block, so a locked section holds its blocks (section-lock.js).
setSectionOf((b) => [...model.sections, ...(model.footer || [])].find((s) => s.blocks.some((x) => x === b || x.children?.includes(b))) || null);
const sayHeld = () => note(sayLocked(document, SECTION_LOCK_NOTE));
const parentStack = (sid, bid) => S(sid)?.blocks.find((b) => b.children?.some((c) => c.id === bid));
const lay = (b) => b.layout[bp];
const sectionEl = (sid) => doc.querySelector(`section[data-section-id="${sid}"]`);
const feEl = (sid) => sectionEl(sid).querySelector('.fluid-engine');
const blockEl = (bid) => doc.querySelector(`.fe-block[data-block-id="${bid}"], .stack-child-container[data-kid="${bid}"]`);
const setArea = (el, a) => { el.style.gridArea = a.join(' / '); };
const same = (a, b) => a.every((v, i) => v === b[i]);

function growRows(s) {
  s.rows[bp] = Math.max(s.rows[bp], ...s.blocks.map((b) => b.layout[bp].area[2] - 1));
}
// While a text is open the section draws the rows its model holds, the spare rows under the text too: a new Heading 1's
// 6 stay under it as it grows and through each Cmd+Z (CAP-Y2BARROWS.json, 5 of 5, two runs). The close draws the section again.
const drawRows = (sid) => { feEl(sid).style.gridTemplateRows = `repeat(${S(sid).rows[bp]},minmax(${bp === 'mobile' ? '24px' : 'calc(var(--container-width) * var(--row-height-scaling-factor))'}, auto))`; };

function note(text) {
  notes.unshift(text);
  notes.length = Math.min(notes.length, 6);
  failNote.noted(); // the author's next action went through: the failure line goes (fail-line.js)
}
// A failure the author caused or must act on: the inspector's note, and the same in plain words on screen (fail-line.js).
function fail(text) {
  note(text);
  removedNote.hide();
  failNote.show(text);
}

// force: a drop that moves nothing is still an undo step on the oracle (GROUPRESIZE.json, TEXTUNDO.json).
// base: what the phone order compares with, when a text's save while typing already laid the section out (textSave).
// placed: a section whose phone places the edit set itself (a View Layouts pick), so it doesn't follow desktop then.
function commit(before, label, force = false, base = before, placed = null) {
  if (keyLift?.holding()) { updateUi(); return; } // an arrow on a lifted block: its drop makes the one step (key-lift.js)
  const foot = footAt !== null && JSON.stringify(model) === footAt; footAt = null;
  const alone = waveAlone !== null && JSON.stringify(model) === waveAlone ? sel?.sid : null; waveAlone = null;
  if (!force && JSON.stringify(model) === before) return;
  pushStep(undoStack, before, label); stepsMade++;
  redoStack.length = 0;
  trash.note(before, model, layerLabel); // blocks the step took off the page, for Layers' Removed list (block-trash.js)
  const phoneSays = followPhoneRows(base, placed, foot, alone);
  keepSel(undoStack, before, sel, JSON.stringify(model)); // the selection before and after the step, for Undo and Redo (undo-select.js)
  keepDraft(keyFor(page), JSON.stringify(model), savedJson, window, savedBaseline); // a closed tab offers it back (draft-keep.js)
  keepSteps();
  note(label);
  updateUi();
  if (phoneSays === true) removedNote.show('Also moved on the phone');
  else if (phoneSays) {
    askedAbout.add(phoneSays);
    removedNote.show('The phone keeps its own order', { label: 'Let the phone follow', missed: () => askedAbout.delete(phoneSays), run: () => { if (letPhoneFollow(phoneSays)) removedNote.show('The phone follows the desktop now'); } });
  }
}

// A saved section whose phone keeps its own order when a block is moved or added on desktop: the author is asked once per
// section and visit. The press restacks the phone, and from then on it follows (phone-order.js restackFromDesktop). The
// same as Restack from Desktop in Edit Section. The footer's sections never follow, so they are not asked about.
const askedAbout = new Set();
const mayRestack = (s) => canRestack(s) && (s.phoneFollows === false || model.sections.includes(s));
function letPhoneFollow(sid) {
  if (editing) finishTextEdit();
  const s = S(sid), before = JSON.stringify(model);
  if (!s || !mayRestack(s)) return false;
  restackFromDesktop(s);
  renderSectionDom(sid);
  commit(before, 'Restacked the phone layout from desktop', false, before, sid);
  return true;
}
// A2: only a section whose blocks an edit changed. A saved page stays as it loads, and undo brings
// the order back with the model. Not while its text is being edited: the close commits again.
let softening = false; // one Escape: the model follows, the page isn't touched
// The model as setScrolling left it after a Scrolling block's foot moved blocks in the phone view, up to the next commit.
// Only a commit of that same model took its phone moves from the foot: a hand move made while one is pending leaves another
// model, and the next commit clears it. A drag's let go and an Escape while it is held take their step first (scrolling-panel.js).
let footAt = null;
// A desktop Wave Intensity or Text Size step that changes the Scrolling block's rows sets the phone stack of a section that
// follows the desktop from the desktop as it was BEFORE the step (setScrolling): a step from two blocks on one area keeps
// it, a step from the first inside the second puts the second first, even when the step moves only the first. Two Scrolling
// blocks: 150 then 0 leaves the second 1/2/6/26 around the first's 1/2/2/26 and the phone keeps the first on top, and 90
// then puts the second first (CAP-T12TWIN.json v); 150, 60 (the first 1/2/3/26, the second 1/2/6/26) and 0 put the second
// first at 0 (CAP-T12SHORT.json H); 150, Large, Medium, Small at Small (I); a drag 0 out to 120 and back to 0 at 300 or 1500
// ms puts it first at 30 on the way back, held, the first going from 1/2/4/26 to 1/2/3/26 inside the second's 1/2/5/26 (E,
// R1 and R2 alike; F, R2 only), and one let go on 60 keeps it (G, R2 only; CAP-T12PAUSEBACK.json W, its fall from two
// blocks on 1/2/5/26). H and I were written as predictions first. Each step does it as it goes, a drag's live ones too, and
// the commit after leaves it: the model as the step left it, up to the next commit, as footAt. Not read: a step that
// changes no rows, three blocks.
let waveAlone = null;
// Returns true when a phone that was asked to follow moved too, or the id of the section to ask about.
function followPhoneRows(before, placed = null, foot = false, alone = null, lag = false) {
  let says = null;
  // Each section's copy before, by id from one table (phone-rows-was.js); the finder is made first, so it sees the JSON.parse that parses.
  const wasOf = wasFinder(), old = JSON.parse(before);
  for (const s of model.sections) {
    const was = wasOf(old.sections, s);
    if (!was || editing?.sid === s.id || s.id === alone || JSON.stringify(was.blocks) === JSON.stringify(s.blocks)) continue;
    if (bp === 'desktop' && s.id !== placed && s.id === sel?.sid && !askedAbout.has(s.id) && mayRestack(s) && asksToFollow(s, was)) says = s.id;
    // The first phone edit of a section that still follows desktop keeps the DOM order, even when a block moves
    // below another (CAP-A2PHONEEDIT e1 to e7, 7 of 7, two reads each). Later edits sort again.
    const first = bp === 'mobile' && was.phoneFollows === true && !was.phoneEdited;
    // A View Layouts pick on a section made here keeps the phone places it sets: every CAP-U10MIXPICK2 pick was read on
    // an Add Blank section, and the phone areas right after it are the layout's (57 of 57), where following desktop would
    // restack 8 of them. Whether the section follows desktop again on a later edit: not read, ours still does.
    const reflowed = s.id !== placed && phoneFollowsMove(s, was, foot, lag);
    if (reflowed && bp === 'desktop' && s.phoneAsked && phoneSwapped(s, was)) says = true;
    if (first && s.phoneEdited) { if (reflowed && !softening) renderSectionDom(s.id); continue; }
    // Later phone edits give taller overlapping blocks priority, including neighbours
    // resized on earlier edits (CAP-A2RESIZEAHEAD, CAP-A2CORPUS1STEPS, CAP-A2CORPUS2).
    const next = (bp === 'mobile' && bornHere(s) && resizedAhead(s.blocks, was.blocks)) || phoneOrder(s.blocks, bornHere(s));
    if (next.every((b, k) => b === s.blocks[k])) { if (reflowed && !softening) renderSectionDom(s.id); continue; }
    s.blocks.splice(0, s.blocks.length, ...next);
    if (softening) continue; // The text stays open, in its place in the page; the close draws this
    // New phone rows need new CSS, or the phone shows the old stack and a press lands on the old place.
    if (reflowed) { renderSectionDom(s.id); continue; }
    const fe = sectionEl(s.id) && feEl(s.id);
    if (!fe) continue;
    const els = next.map((b) => fe.querySelector(`:scope > .fe-block[data-block-id="${b.id}"]`));
    if (els.some((e) => !e)) continue;
    let at = fe.querySelector(':scope > .fe-block');
    for (const el of els) {
      if (el === at) { do at = at.nextElementSibling; while (at && !at.matches('.fe-block')); } else fe.insertBefore(el, at);
    }
  }
  return says;
}

// A section built here follows any desktop move or resize on the phone until the phone is moved by
// hand (CAP-DESKMOVE*.json). A saved page has no flag: a saved section can't be read (0006), so it stays.
// foot: the blocks that moved on the phone moved only to follow a Scrolling block's foot as Wave Intensity changed its
// rows; that is no hand move, so a later desktop move still reorders the phone (CAP-T12FOLLOW.json, plan V against W).
// lag: the desktop order is the one before the edit (a Scrolling block's step, followPhoneRows).
function phoneFollowsMove(s, was, foot = false, lag = false) {
  if (s.phoneFollows == null) return false;
  // Each block with its copy before the edit, and the phone places of those taken away, read in one pass (phone-follow-pairs.js).
  const { same, gone } = followPairs(s, was);
  const changed = (name, part) => same.some(([b, o]) => part(b.layout[name].area).join() !== part(o.layout[name].area).join());
  // A block taken away, on either width: the stack closes up, keeping the gaps above the others
  // (CAP-TURNTEST4 d1, CAP-A2EDITS2 p and h, CAP-A2ROUND1 a).
  closeUp(s, gone);
  if (bp === 'mobile') {
    if (!gone.length && changed('mobile', (a) => a)) s.phoneEdited = true;
    // Why it stopped counts for a new block later: a hand move, or overlap from a phone resize (CAP-A2ROUND2 m1 against f1).
    if (!gone.length && s.phoneFollows !== false) {
      const moved = !foot && changed('mobile', (a) => a.slice(0, 2));
      if (moved || phoneOverlaps(s)) { s.phoneFollows = false; s.phoneStop = moved ? 'move' : 'overlap'; }
    }
    return gone.length > 0;
  }
  if (bornHere(s) && s.phoneFollows === false && s.phoneStop === 'overlap' && !gone.length && same.length === s.blocks.length && phoneOverlaps(s)) {
    return stoppedMove(s, same);
  }
  // Typing in a text counts as an edit even when no size changes, so the order turns (CAP-A2TYPED3 y5).
  const typed = same.some(([b, o]) => b.html !== o.html);
  // lag 'kept': a Scrolling step that left the desktop rows still sets the stack from the desktop before it (setScrolling).
  if (!(s.phoneFollows && (changed('desktop', (a) => a) || typed || lag === 'kept'))) return gone.length > 0;
  const top = () => s.blocks.reduce((t, b) => (b.layout.mobile.area[0] < t.layout.mobile.area[0] ? b : t));
  const first = top(), moved = followDesktopEdit(s, lag ? was.blocks : null), now = top();
  // A text edit that brings a one-phone-row block back to first on the phone drops each Text it changed to the
  // rows its content needs, and the section gives those rows back; a move that does the same leaves it
  // (CAP-A2SHRINKB1, B1: 10 of 10 fresh, both builds agreeing). Read with two blocks, the one-row Line last
  // before the edit; with more blocks "was not first" is inferred.
  const na = now.layout.mobile.area;
  if (typed && now !== first && na[0] === 1 && na[2] === 2) {
    const m = measure(feEl(s.id));
    for (const [b, o] of same) {
      if (b.type !== 'text' || b.html === o.html) continue;
      const a = b.layout.desktop.area, give = a[2] - a[0] - contentRows(b, m);
      if (give <= 0) continue;
      b.layout.desktop.area = [a[0], a[1], a[2] - give, a[3]];
      s.rows.desktop = Math.max(...s.blocks.map((x) => x.layout.desktop.area[2] - 1), s.rows.desktop - give);
    }
  }
  return moved || gone.length > 0;
}

// A focused field keeps the panel from redrawing, so Undo and Redo let go of it, then give it back: the field shows the
// value undone, keeps the focus and puts the caret at its end (CAP-T15CHEAP.json, read on Design; inferred on Animation's fields).
// Typing not yet taken in a Design field stays there through the undo, still not taken (CAP-T15FIELDENDS.json): the field
// shows its value before the blur, so the blur takes nothing, and gets the typing back after the redraw.
const leaveField = () => {
  // A Scrolling block's range keeps the focus through Cmd+Z and Cmd+Shift+Z there (CAP-T12KEYJOIN.json M and N: Wave
  // Intensity on the desktop; CAP-T12RANGEUNDO.json S, T and P: Item Spacing, Text Size's range, Wave Intensity in the phone view). So does Thickness's (CAP-T12THICKJOIN.json).
  const r = document.activeElement?.closest?.('#block-panel input[type="range"][data-scr-range], #block-panel input[type="range"][data-design="strokePx"]');
  if (r) return { q: r.dataset.scrRange ? `input[type="range"][data-scr-range="${r.dataset.scrRange}"]` : 'input[type="range"][data-design="strokePx"]', text: null, range: true };
  // A Code, Embed data or Markdown field the same (ours, not read): held, it kept the text undone away on show, and the next
  // key wrote it back. Its blur takes typing not yet a step as one first (the field's change), so the Undo takes that.
  const c = document.activeElement?.closest?.('#block-panel textarea[data-content="code"], #block-panel textarea[data-content="embedHtml"], #block-panel textarea[data-content="markdown"]');
  if (c) { const q = `textarea[data-content="${c.dataset.content}"]`; c.blur(); return { q, text: null }; }
  const f = document.activeElement?.closest?.('#block-panel input[data-afield], #block-panel input[type="text"][data-design]');
  if (!f) return null;
  const q = f.dataset.afield ? `input[data-afield="${f.dataset.afield}"]` : `input[type="text"][data-design="${f.dataset.design}"]`;
  const text = f.dataset.design && f.value !== f.defaultValue ? f.value : null;
  if (text !== null) f.value = f.defaultValue;
  f.blur();
  return { q, text };
};
const backToField = (held) => {
  const f = held && blockPanel.querySelector(held.q);
  if (!f) return;
  // A value set by script is not one the field's change sees, so Enter or the blur takes it by hand (keptField below).
  if (held.range) { f.focus(); return; }
  if (held.text !== null) { f.value = held.text; f.dataset.kept = '1'; }
  caretAtEnd(f);
};
// A step that changed a section out of the canvas's view brings it back and flashes its changed blocks (undo-reveal.js).
const revealUndone = (before) => { if (revealChange(before, model, { win: frame.contentWindow, sectionEl, blockEl })) placeChrome(); };
// pick: a pick on Undo's or Redo's history list, which keeps today's selection rule (undo-select.js is for one step).
function undo(button = false, pick = false) {
  settleAccField();
  rowKeys.flush();
  // The Undo button during an edit: the edit closes, its last step goes, and the block lets go (CAP-Y2EDIT.json, CAP-ESC1.json).
  const ed = editing;
  // The Undo button lets a block selected with only its toolbar go as well; Cmd+Z keeps it (CAP-E7REOPEN3.json "Clear, Undo",
  // CAP-82UNDO.json). Not read: with a panel, menu or popover open, or a group: the block stays.
  const bare = button && !ed && sel && !sel.more?.length && designOpen !== sel.bid && !vAlignOpen && !shapeUi
    && [linkPop, pinPop, addMenu, layersPanel, contextMenu, layoutsPanel, $('button-style-menu'), $('arrange-menu')].every((el) => el.hidden);
  if (ed) finishTextEdit();
  if (!undoStack.length) { if (ed) select(null); return; }
  const focusBefore = document.activeElement;
  const focusedSection = chrome.contains(focusBefore) && chromeSid();
  const hold = unsettled?.lost ? unsettled : null;
  unsettled = null;
  stored = null; if (thickCustom) thickCustom.from = null; // custom stays, checked (thickCustom)
  const held = leaveField();
  if (shapeUi && !shapeUi.section && sel && B(sel.sid, sel.bid)?.type === 'video') closeShapePop(); // CAP-T7COLOR3.json
  const now = JSON.stringify(model);
  redoStack.push(textRises.get(now) ?? now); keepLabel('redo', redoStack, labelOf('undo', undoStack), stepTimeAt(undoStack, undoStack.length - 1) || undefined);
  const selWas = passSel('undo', undoStack, redoStack); // the selection held before the step (undo-select.js)
  if (hold) holdUndone = { hold, json: redoStack.at(-1) };
  // The layout a section shows before Undo sets the step of the one it goes back to, with the Layouts panel open or
  // closed (restep: CAP-U10WALK2.json, CAP-U10UNDOCLOSED-A.json). Only sections the Undo changes, in the same mix.
  const was = new Map(model.sections.map((s) => { const m = s.id === layoutsSid ? layoutsMix : sectionMix(s); return [s.id, [JSON.stringify(s), m?.key, m?.list.length ? layoutShown(s, m, null) : null]]; }));
  const lines = scrollLines();
  model = JSON.parse(undoStack.pop());
  for (const s of model.sections) {
    const [json, key, left] = was.get(s.id) || [];
    if (json !== JSON.stringify(s)) folds.open(s.id); // Undo opens a folded section it reaches into (section-fold.js)
    if (json == null || json === JSON.stringify(s) || !s.blocks.length) continue;
    const m = s.id === layoutsSid ? openedMix() : sectionMix(s);
    if (m && m.key === key) restep(s, m, left, wordsAt(s.id));
  }
  undoRuns++;
  note('Undo');
  // The open section panel keeps the custom height it showed, number and slider, and its pressed Height and
  // Alignment buttons, until it opens again; the section takes the state undone (difference 99, CAP-P3UNDO.json,
  // CAP-P3UNDO2.json; the buttons CAP-P3ALIGN.json, CAP-P3ALIGN2.json, CAP-P3ALIGN4.json). Redo is not read.
  const shown = sectionPanel.hidden ? [] : [...sectionPanel.querySelectorAll('.sp-custom-height input')].map((e) => e.value);
  if (shown.length === 2) heightShown = [secSid(), ...shown];
  if (!sectionPanel.hidden && secSid()) segShown = [secSid(), Object.fromEntries(['height', 'valign'].map((a) => [a, sectionPanel.querySelector(`[data-sact="${a}"][aria-pressed="true"]`)?.dataset.v]))];
  renderAll();
  refitUndone(now);
  refitScrollingUndone(now, lines);
  syncLayouts();
  revealUndone(now);
  keepDraft(keyFor(page), JSON.stringify(model), savedJson, window, savedBaseline); // undone to the saved page: no draft (draft-keep.js)
  keepSteps();
  redrawCodeModal(); // an open Code Editor view shows the block undone (code-file.js)
  if (ed || bare) select(null); else if (pick || !selectKept(selWas)) backToField(held);
  // The browser can still report the focused control until it blurs after the redraw.
  if (focusedSection && !S(focusedSection) && [focusBefore, document.body].includes(document.activeElement)) {
    frame.focus({ preventScroll: true });
  }
  holdSel(sel, JSON.stringify(model));
}
function redo(pick = false) {
  settleAccField();
  const ed = editing;
  if (ed) finishTextEdit();
  if (!redoStack.length) { if (ed) select(null); return; }
  unsettled = null;
  stored = null; if (thickCustom) thickCustom.from = null; // custom stays, checked (thickCustom)
  const held = leaveField();
  undoStack.push(JSON.stringify(model)); keepLabel('undo', undoStack, labelOf('redo', redoStack), stepTimeAt(redoStack, redoStack.length - 1, 'redo') || undefined);
  const selAfter = passSel('redo', redoStack, undoStack); // the selection held after the step (undo-select.js)
  const had = new Set(model.sections.flatMap((o) => o.blocks.map((x) => x.id)));
  const json = redoStack.pop();
  model = JSON.parse(json); keepDraft(keyFor(page), json, savedJson, window, savedBaseline); keepSteps(); // draft-keep.js, undo-keep.js
  // A rule S hold undone comes back with its Redo and falls when let go (CAP-R2HOLDVIEWUNDO-A/B.json E: held 1/2/7/15, Cmd+Z
  // 1/2/7/10, Cmd+Shift+Z 1/2/7/15, Escape 1/2/5/15).
  if (holdUndone?.json === json) { unsettled = holdUndone.hold; holdUndone = null; }
  undoRuns++;
  note('Redo');
  renderAll();
  refitUndone(undoStack.at(-1));
  syncLayouts();
  revealUndone(undoStack.at(-1));
  redrawCodeModal();
  if (ed) { select(null); holdSel(sel, json); return; }
  // A block that comes back comes back selected (CAP-Y2KEYS.json).
  const back = model.sections.flatMap((o) => o.blocks.filter((x) => !had.has(x.id)).map((x) => ({ sid: o.id, bid: x.id })));
  if (back.length === 1) select(back[0]); else if (pick || !selectKept(selAfter)) backToField(held);
  holdSel(sel, json);
}

// The selection an Undo or Redo brings back (undo-select.js): undefined, none kept, gives false and today's rule holds. null
// lets the blocks go. Else the kept blocks still on the page and shown in this view, selected, the toolbar and the focus on them;
// none of them left, today's rule. The same selection as now gives false too: the field kept through the step keeps its focus.
function selectKept(k) {
  if (k === undefined) return false;
  if (k === null) { if (!sel) return false; select(null); return true; }
  const ids = S(k.sid) ? k.ids.filter((id) => B(k.sid, id) && blockEl(id)?.getClientRects().length) : [];
  if (!ids.length || (sel?.sid === k.sid && [sel.bid, ...(sel.more || [])].join() === ids.join())) return false;
  select({ sid: k.sid, bid: ids[0], more: ids.slice(1) });
  frame.focus({ preventScroll: true }); blockEl(ids[0])?.focus({ preventScroll: true });
  return true;
}

// ---------- rendering ----------
// After undo, redo or a reload of the model the selected block may no longer exist.
function dropMissingSelection() {
  if (!sel) return;
  const s = S(sel.sid);
  const ids = [sel.bid, ...(sel.more || [])].filter((id) => s && B(sel.sid, id));
  sel = ids.length ? { sid: sel.sid, bid: ids[0], more: ids.slice(1) } : null;
}

// The site header lies over the first section in the canvas too, as in the oracle editor;
// the first section is padded by its height after every render (render.js HEADER_SCRIPT).
function fitHeader() {
  const h = doc.getElementById('header');
  const first = doc.querySelector('main#page .page-section');
  if (first) first.style.paddingTop = h ? `${h.getBoundingClientRect().height}px` : '';
  fitSummaryWalls(doc);
  fitScaledText(doc); // after every render, Scaled Text lines fill their blocks at the canvas's width (scaled-text.js)
}
// The header follows the model: a model without one (a replayed trace) shows none.
let headerJson = null;
function renderHeaderOnce() {
  const json = JSON.stringify(model.header || null), theme = headerTheme(model);
  if (json === headerJson) { const on = doc.getElementById('header'); if (on) on.dataset.sectionTheme = theme; return; }
  headerJson = json;
  const old = doc.getElementById('header') || doc.getElementById('header-slot');
  if (!old) return;
  if (!model.header) { old.outerHTML = '<div id="header-slot"></div>'; return; }
  old.outerHTML = renderHeader(model.header, theme);
  canvasKeys(doc.getElementById('header'));
  new win.Function(HEADER_SCRIPT)();
}
// Site Styles picks (U12): their fonts and rules sit at the end of the canvas's head.
let appliedStyles = null;
let onStylesApplied = null;
let onStylesWillApply = null;
function applySiteStyles() {
  const next = JSON.stringify(model.siteStyles || null);
  if (next === appliedStyles) return;
  appliedStyles = next;
  onStylesWillApply?.(); // A pack preview goes first: the page draws the styles as they now are.
  for (const el of doc.head.querySelectorAll('[data-fe-site-styles]')) el.remove();
  doc.head.insertAdjacentHTML('beforeend', siteStylesHead(model.siteStyles));
  themeColors = null;
  onStylesApplied?.();
  syncDark();
}
// Dark Mode (ss-dark-mode.js): Preview follows the visitor's system as the published page does, with the footer's
// Light / Dark switch the published page and the export draw; Dark preview in the Colors view shows the dark themes
// while editing too, with no switch, since it holds dark. Otherwise the canvas draws each section's own theme.
let darkPreview = false;
function syncDark() {
  if (!doc) return;
  const preview = document.body.classList.contains('is-preview'), keys = darkPreview || preview ? darkKeys(model.siteStyles) : null;
  if (keys || doc.defaultView.__feDark) bindDarkMode(doc, keys, { force: darkPreview ? 'dark' : null, toggle: preview && !darkPreview });
}
// A redraw swaps in new block elements; when the focus sat on a block there, it goes to the selected block again
// instead of falling to the body. A frame keeps its activeElement when the focus moves to the side panel, so it
// counts only while the frame itself has the focus.
const blockHadFocus = (root) => !!root && doc.hasFocus() && root.contains(doc.activeElement) && !!doc.activeElement.closest('.fe-block, .stack-child-container');
const refocusSelected = (had) => { if (had && sel?.bid) blockEl(sel.bid)?.focus({ preventScroll: true }); };
function renderAll() {
  previewOutputs.refresh();
  dropMissingSelection();
  applySiteStyles();
  renderHeaderOnce();
  const page = doc.getElementById('page'), had = blockHadFocus(page);
  page.innerHTML = renderPage(model) || EMPTY_PAGE_HTML; // a page with no sections keeps an Add Section button (section-chrome.js)
  drawFooter(doc, renderFooter(model), model); // the site footer under the page, edited after Edit Footer (footer-edit.js)
  releaseRaw(doc); // author HTML in place, cleaned of script, before anything reads the blocks (raw-held.js)
  fitHeader();
  for (const s of model.sections) decorate(s.id);
  if (footerEditing()) for (const s of model.footer) decorate(s.id);
  drawSelection();
  refocusSelected(had);
  updateUi();
}

function renderSectionDom(sid) {
  const ids = [sid, ...model.sections.filter((s) => s.blocks.some((b) => b.codeOf === sid)).map((s) => s.id)];
  const had = [...new Set(ids)].some((id) => blockHadFocus(sectionEl(id)));
  for (const id of new Set(ids)) {
    const tmp = doc.createElement('div');
    tmp.innerHTML = renderSection(S(id), model);
    releaseRaw(tmp);
    sectionEl(id).replaceWith(tmp.firstElementChild);
    decorate(id);
  }
  renderHeaderOnce();
  fitHeader();
  drawSelection();
  refocusSelected(had);
}

// A section with nothing to show on a phone gets a note in the Mobile view (phone-empty.js); not the site footer's.
// In a stage too narrow for Desktop View (view-fit.js) its words say how to get it (scout 11, slice 9).
const drawPhoneNote = (sid) => { const s = model.sections.find((x) => x.id === sid); drawPhoneEmpty(sectionEl(sid), s, bp === 'mobile' && !!s, { desk: stage.clientWidth >= DESK_MIN, need: windowFor(DESK_MIN, stage), editable: !!s && sectionEditable(model, sid) }); };
// A section with no blocks on the desktop canvas says what to do in it (blank-hint.js); in the Mobile view the note above says it.
const drawBlank = (sid) => drawBlankHint(sectionEl(sid), S(sid), bp === 'desktop' && !isFooterSection(model, sid) && sectionEditable(model, sid));
// Show all puts every block of the section back on mobile as one undo step; Switch to Desktop View to add blocks: deskForBlocks.
function phoneEmptyAct(sid, act) {
  if (!S(sid) || document.body.classList.contains('is-preview')) return;
  if (editing) finishTextEdit();
  if (act === 'show-all') {
    const before = JSON.stringify(model);
    if (!showAllOnMobile(S(sid))) return;
    growRows(S(sid));
    renderSectionDom(sid);
    commit(before, `Showed every block of ${sid} on mobile`);
    return;
  }
  deskForBlocks(sid);
}
// Switch to Desktop View to add blocks (ours; the oracle's phone view has none, CAP-T14PLACE.json): from a blank section's note
// or the phone card (section-chrome.js DESK_BTN). Desktop View shows and the section's Add Block opens, the focus in its
// Search. In a window too narrow for Desktop View (view-fit.js; 1440 at 200 % zoom is one) the view stays, the note strip says
// how to get it (zoom out or a wider window), and the focus goes to (or stays on) the button pressed (scout 11, slice 9): a
// press on the chrome's leaves it where it was, as the chrome takes no focus from a mouse.
function deskForBlocks(sid, btn = null) {
  if (!viewFit.fits()) { viewFit.allow('desktop', deskHow); if (btn?.isConnected && btn.ownerDocument.activeElement !== btn) btn.focus({ preventScroll: true }); return; }
  setBp('desktop');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    sectionEl(sid)?.scrollIntoView({ block: 'start' });
    select(null); hoverSid = sid; placeChrome();
    chrome.querySelector('button[data-sc="add-block"]')?.click();
  }));
}
// Fold (section-fold.js): a folded section is drawn as a bar; its Unfold draws it again. The view only, no undo step.
const folds = sectionFolds({ words: blockWords, unfolded: (sid) => { if (S(sid)) renderSectionDom(sid); placeChrome(); } });
// The site header's links and a block's own fields and form buttons take no Tab while editing, so Tab goes from the top bar
// to the blocks and a selected block's next Tab is its toolbar; canvas forms are noValidate, so Enter in a field never
// pops the browser's bubble, and their submit is stopped while editing (the doc's submit listener), so it never sends.
// Preview and the published page keep both (scout 6 slices 3 and 8; ours). A control with its own disabled attribute takes
// no Tab anyway and is left as drawn: a Markdown task box (markdown.js) stays the oracle's <input disabled type=checkbox>.
const KEYLESS = '#header :is(a[href], button), .fe-block :is(input, select, textarea):not([disabled]), .fe-block form :is(button, a[href])';
function canvasKeys(root) {
  if (!root) return;
  const off = !document.body.classList.contains('is-preview');
  if (off) {
    for (const el of root.querySelectorAll(KEYLESS)) { el.tabIndex = -1; el.dataset.feKeyless = ''; }
    for (const f of root.querySelectorAll('.fe-block form')) { if (!f.noValidate) { f.noValidate = true; f.dataset.feKeyless = ''; } }
  } else {
    // On entry and on every Preview redraw, leave the page's controls in Tab order without their editor wrappers.
    // Leaving Preview redraws the blocks with decorate's Edit (or Edit Footer) tab stops.
    for (const el of root.querySelectorAll('.fluid-engine.is-editing > .fe-block[tabindex]')) el.removeAttribute('tabindex');
    for (const el of root.querySelectorAll('[data-fe-keyless]')) { if (el.matches('form')) el.noValidate = false; else el.removeAttribute('tabindex'); delete el.dataset.feKeyless; }
  }
}
function decorate(sid) {
  markHiddenSection(sectionEl(sid), S(sid));
  markViewHidden(sectionEl(sid), S(sid), bp); // Hide on Mobile / Desktop (section-view-hide.js)
  folds.draw(sectionEl(sid), S(sid));
  const fe = feEl(sid);
  fe.classList.add('is-editing');
  fe.dataset.gridIsVisible = 'false';
  markCells(sid); // role grid, its name, each block a gridcell with aria-selected and a name (grid-aria.js)
  for (const el of fe.querySelectorAll(':scope > .fe-block')) {
    el.tabIndex = sectionEditable(model, sid) ? 0 : -1; // a part the footer mode closes takes no Tab (footer-edit.js)
    el.dataset.isSelected = String(sel?.bid === el.dataset.blockId);
    el.dataset.isNearDraggedBlock = 'false';
    el.dataset.isMatchingWidth = 'false';
    el.dataset.isMatchingHeight = 'false';
  }
  drawLabels(sid);
  drawPhoneNote(sid);
  drawBlank(sid);
  drawLostVideos(sid);
  canvasKeys(sectionEl(sid));
  grid.redraw([sid]); // Show Grid (grid-toggle.js): a redrawn section gets its resting grid back
  hiddenShow.redraw([sid]); // Show Hidden Blocks (hidden-show.js): this view's hidden blocks as boxes
}

// A video whose clip the tab cannot read (a blob: address from before a reload) says so on the block and in the Block
// Editor, and once on screen per clip in the failure line (video-lost.js, fail-line.js; scout 7 slice 3). An address not
// read yet is read once; when it leads nowhere, the sections holding it are marked and an open Block Editor drawn again.
const lostSaid = new Set();
const blobVideos = (blocks) => blocks.flatMap((o) => [o, ...(o.children || [])]).filter((b) => b.type === 'video' && !b.html && isBlobClip(b.video?.src));
function clipFound(src) {
  for (const s of [...model.sections, ...(model.footer || [])]) if (sectionEl(s.id) && blobVideos(s.blocks).some((b) => b.video.src === src)) drawLostVideos(s.id);
  if (sel && !blockPanel.hidden && B(sel.sid, sel.bid)?.video?.src === src) renderBlockPanel();
}
function drawLostVideos(sid) {
  const vids = blobVideos(S(sid)?.blocks || []), lost = vids.filter((b) => clipLost(b.video.src));
  for (const b of vids) if (!clipLost(b.video.src)) { const src = b.video.src; probeClip(src).then((gone) => { if (gone) clipFound(src); }); }
  for (const b of lost) drawLostVideo(blockEl(b.id));
  const fresh = lost.filter((b) => !lostSaid.has(b.video.src));
  if (!fresh.length) return;
  for (const b of fresh) lostSaid.add(b.video.src);
  queueMicrotask(() => fail(lostWords(fresh.length)));
}

// The label pill of every block (U3, parity/findings/MARKS.json, labels): 22px above the block, seen
// only on hover. Its box is in the page all the time and takes the pointer, even at opacity 0.
const ROUTE_HINT = routeHint(), keysId = (bid) => `fe-keys-${bid}`; // '⌥F10 tools · ⌥⇧E section' (key-hints-more.js)
function drawLabels(sid) {
  const fe = feEl(sid);
  for (const el of fe.querySelectorAll(':scope > .fe-label')) el.remove();
  for (const b of S(sid).blocks) {
    if (!lay(b) || lay(b).hidden) continue;
    const g = doc.createElement('div');
    g.className = 'fe-label';
    g.dataset.for = b.id;
    setArea(g, lay(b).area);
    const tag = doc.createElement('span');
    tag.className = 'fe-label-tag';
    // A stand-in is a Shape in the model and goes by the name the Add Block menu gave it (CAP-X13LABELS.json).
    // A block given its own name from its Layers row goes by it (layers-rename.js).
    tag.textContent = b.layerName ? b.layerName : b.label === 'form' ? 'Form' : kindName(b); // block-kind.js, as the block's gridcell is named
    g.append(tag);
    // An image with no alt text: a dot on its pill, so a page's missing ones can be found (alt-hint.js).
    if (b.type === 'image' && needsAlt(b)) { const dot = doc.createElement('span'); dot.className = 'fe-label-noalt'; dot.title = 'No alt text'; g.append(dot); }
    // A block shown on this layout alone says so after its name: Phone only or Desktop only (phone-only.js).
    if (onlyIn(b, bp)) { const only = doc.createElement('span'); only.className = 'fe-label-only'; only.textContent = ONLY_LABEL[bp]; g.append(only); }
    // The keys to its toolbar and its section's buttons, shown after the name only while the block has a Tab's focus
    // (drawHover), and read with it by a screen reader (markCells). Ours, J14: the oracle shows no key hint.
    if (ROUTE_HINT) { const keys = doc.createElement('span'); keys.className = 'fe-label-keys'; keys.id = keysId(b.id); keys.textContent = ROUTE_HINT; g.append(keys); }
    fe.append(g);
  }
  readOrder.draw([sid]); // Reading order (reading-order.js): each shown block's place in the page's order, jumps in red
  phoneNums.draw([sid]); // Phone order (phone-numbers.js): each shown block's place in the phone's order, Mobile view only
  changes.redraw([sid]); // Changes (changes-view.js): the rings of what differs from the last Save, in this view
  blockNotes.draw(sid); // Notes (block-notes.js): a yellow tab on each block with a note, and the open note's box
  drawScheduleBadges(fe, S(sid).blocks, (b) => (lay(b) && !lay(b).hidden ? lay(b).area : null), document.body.classList.contains('is-preview')); // a scheduled block's clock badge (block-schedule.js)
  animMarks.redraw([sid]); // Animations (anim-badges.js): each animated block's trigger mark in this view
}

// Hover (U3): the same two rings as a selection, under it (10000 + z, Z5), with the block's pill.
// Not while a block is held, and not on a block that is selected.
let hoverBid = null;
let focusHover = null; // the block reached by Tab (focus-hover.js): its pill shows its keys too
function drawHover() {
  for (const el of doc.querySelectorAll('.fe-indicator.is-hover')) el.remove();
  for (const el of doc.querySelectorAll('.fe-label.is-on, .fe-label.is-keyed')) el.classList.remove('is-on', 'is-keyed');
  // A selected image with no alt text keeps its pill, with the dot, in sight (alt-hint.js).
  if (sel && !sel.more?.length && needsAlt(B(sel.sid, sel.bid))) feEl(sel.sid)?.querySelector(`:scope > .fe-label[data-for="${sel.bid}"]`)?.classList.add('is-on');
  if (!hoverBid || gesture?.type && gesture.type !== 'pending') return;
  // The pointer on a block the box touches: its label, on the ring it has (CAP-X13SEL2.json).
  if (boxUp && boxTouched.ids.includes(hoverBid)) { feEl(boxTouched.sid).querySelector(`:scope > .fe-label[data-for="${hoverBid}"]`)?.classList.add('is-on'); return; }
  if (sel && [sel.bid, ...(sel.more || [])].includes(hoverBid)) return;
  const el = blockEl(hoverBid);
  if (!el) return;
  const sid = el.closest('section').dataset.sectionId;
  const b = B(sid, hoverBid);
  if (!b) return;
  const ind = doc.createElement('div');
  ind.className = 'fe-indicator is-hover';
  // A stack's child (pointed at from its Layers row): the ring on the child's own box.
  if (parentStack(sid, hoverBid)) { ind.classList.add('is-kid'); el.append(ind); return; }
  setArea(ind, lay(b).area);
  ind.style.zIndex = String(10000 + lay(b).z);
  feEl(sid).append(ind);
  const pill = feEl(sid).querySelector(`:scope > .fe-label[data-for="${hoverBid}"]`);
  pill?.classList.add('is-on');
  // Reached by Tab, never by the pointer: the keys to its toolbar and section buttons (J14).
  if (focusHover?.focused() === hoverBid) pill?.classList.add('is-keyed');
}
function setHover(bid) {
  if (bid === hoverBid) return;
  hoverBid = bid;
  drawHover();
}

// The band in each gap of a selected stack, seen on hover (S3.json gapHandle): as wide as the gap
// and as long as the stack, with a 5 by 24 grip in its middle. A drag changes the gap by half its way.
function drawGapHandles(b, el) {
  if (b.gap === 'fill' || !el) return;
  const kids = [...el.querySelectorAll(':scope .sqs-stack-container > .stack-child-container')].filter((k) => k.offsetParent);
  const row = win.getComputedStyle(el.querySelector('.sqs-stack-container')).flexDirection === 'row';
  const host = el.querySelector('.sqs-block-stack'), q = host.getBoundingClientRect();
  const ox = q.left + host.clientLeft, oy = q.top + host.clientTop;
  kids.slice(0, -1).forEach((k, n) => {
    const a = k.getBoundingClientRect(), c = kids[n + 1].getBoundingClientRect();
    const h = doc.createElement('div');
    h.className = `stack-gap-handle${row ? ' is-row' : ''}`;
    h.style.cssText = row ? `left:${a.right - ox}px;top:0;width:${c.left - a.right}px;height:100%` : `left:0;top:${a.bottom - oy}px;width:100%;height:${c.top - a.bottom}px`;
    h.append(doc.createElement('i'));
    host.append(h);
  });
}
function startGapDrag(e, row) {
  const { sid, bid } = sel, b = B(sid, bid), before = JSON.stringify(model);
  const g = b.gap, g0 = g ?? 20, p0 = row ? e.clientX : e.clientY;
  const move = (ev) => { b.gap = Math.max(0, g0 + Math.round(((row ? ev.clientX : ev.clientY) - p0) / 2)); renderSectionDom(sid); };
  const on = [[win, 'pointermove', move], [win, 'pointerup', up], [win, 'pointercancel', up], [win, 'keydown', up], [window, 'keydown', up]];
  function up(ev) { // Escape or a pointercancel puts the gap back with no undo step, and the stack stays selected (J07)
    if (ev.type === 'keydown' && ev.key !== 'Escape') return;
    for (const [o, t, f] of on) o.removeEventListener(t, f, true);
    if (ev.type === 'pointerup') return commit(before, `Gap set on ${bid}`);
    if (ev.type === 'keydown') { ev.preventDefault(); ev.stopImmediatePropagation(); }
    if (g === undefined) delete b.gap; else b.gap = g; renderSectionDom(sid);
  }
  try { doc.documentElement.setPointerCapture(e.pointerId); } catch {} // the handle is redrawn each move; a let-go off the canvas still ends it
  for (const [o, t, f] of on) o.addEventListener(t, f, true);
}

// The grid's ARIA marks (A1, grid-aria.js): aria-selected follows the selection on each redraw; none in Preview.
function markCells(sid, named = true) {
  const k = model.sections.findIndex((x) => x.id === sid), f = model.footer?.findIndex((x) => x.id === sid) ?? -1, s = k >= 0 ? model.sections[k] : model.footer?.[f];
  if (!s || !doc || !sectionEl(sid) || !feEl(sid)?.classList.contains('is-editing')) return; // a footer the canvas does not edit now is not a grid
  markGridAria(feEl(sid), { on: !document.body.classList.contains('is-preview'), ids: sel?.sid === sid ? [sel.bid, ...(sel.more || [])] : [], name: k >= 0 ? gridName(s, k + 1) : s.name || `Footer section ${f + 1}`,
    label: named ? (bid) => cellLabel(B(sid, bid), blockWords) : null,
    // The keys on the block's pill (drawLabels) are read after its name: a block hidden in this view has no pill.
    describe: (bid) => { const b = B(sid, bid); return b && lay(b) && !lay(b).hidden && ROUTE_HINT ? keysId(bid) : null; } });
}
function drawSelection() {
  for (const s of [...model.sections, ...(model.footer || [])]) markCells(s.id, false);
  drawSelectionLayers();
  drawHover();
  placeToolbar();
}
// Thin rings on blocks that aren't the selection: those a box touches, those a group leaves.
function drawRings({ sid, ids }) {
  for (const id of ids) {
    const b = B(sid, id), el = blockEl(id);
    if (!b || !el) continue;
    el.dataset.isSelected = 'true';
    const ind = doc.createElement('div');
    ind.className = 'fe-indicator is-member';
    setArea(ind, lay(b).area);
    ind.dataset.z = lay(b).z;
    ind.style.zIndex = String(10000 + lay(b).z);
    feEl(sid).append(ind);
  }
}
function drawSelectionLayers() {
  for (const el of doc.querySelectorAll('.fe-indicator, .stack-gap-handle')) el.remove();
  // A held block stays selected (traces T0004 to T0006 mid); only its layers go away.
  if (gesture?.type === 'move' || gesture?.type === 'resize' || gesture?.type === 'gresize') return;
  for (const el of doc.querySelectorAll('[data-is-selected="true"]')) el.dataset.isSelected = 'false';
  if (leftRings) drawRings(leftRings);
  if (boxUp && !marquee) drawRings(boxTouched);
  if (!sel) return;
  const b = B(sel.sid, sel.bid);
  const el = blockEl(sel.bid);
  if (el) el.dataset.isSelected = 'true';
  const ind = doc.createElement('div');
  ind.className = 'fe-indicator';
  const stack = parentStack(sel.sid, sel.bid);
  // A child: its eight handles on its own box, and a thin line around the stack.
  if (stack) {
    const line = doc.createElement('div');
    line.className = 'fe-indicator is-member';
    setArea(line, lay(stack).area);
    line.dataset.z = lay(stack).z;
    feEl(sel.sid).append(line);
    ind.classList.add('is-kid');
    for (const dir of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) {
      const h = doc.createElement('div');
      h.className = 'fe-handle';
      h.dataset.dir = dir;
      ind.append(h);
    }
    el?.append(ind);
    return;
  }
  if (b.type === 'stack' && !gesture && !sel.more?.length) drawGapHandles(b, el);
  setArea(ind, gesture?.target || lay(b).area);
  ind.style.zIndex = '999999';
  ind.dataset.z = lay(b).z;
  for (const dir of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) {
    const h = doc.createElement('div');
    h.className = 'fe-handle';
    h.dataset.dir = dir;
    ind.append(h);
  }
  if (b.locked && !sel.more?.length) ind.insertAdjacentHTML('beforeend', `<span class="fe-lock">${LOCK_ICON}</span>`);
  feEl(sel.sid).append(ind);
  for (const id of sel.more || []) {
    const o = B(sel.sid, id);
    const el2 = blockEl(id);
    if (el2) el2.dataset.isSelected = 'true';
    const ind2 = doc.createElement('div');
    ind2.className = 'fe-indicator';
    setArea(ind2, gesture?.moreTargets?.[id] || lay(o).area);
    ind2.dataset.z = lay(o).z;
    feEl(sel.sid).append(ind2);
  }
  // A group (X8, gap review screenshot): one outline with eight handles around all selected
  // blocks; each block keeps a thin outline. The handles resize the group (GROUPRESIZE.json).
  if (marquee || sel.more?.length) for (const el3 of feEl(sel.sid).querySelectorAll('.fe-indicator')) { el3.classList.add('is-member'); el3.replaceChildren(); el3.style.zIndex = String(10000 + parseInt(el3.dataset.z, 10)); }
  if (!marquee && sel.more?.length) {
    const areas = [sel.bid, ...sel.more].map((id) => (id === sel.bid ? gesture?.target : gesture?.moreTargets?.[id]) || lay(B(sel.sid, id)).area);
    const box = [Math.min(...areas.map((a) => a[0])), Math.min(...areas.map((a) => a[1])), Math.max(...areas.map((a) => a[2])), Math.max(...areas.map((a) => a[3]))];
    const g = doc.createElement('div');
    g.className = 'fe-indicator is-group';
    setArea(g, box);
    if (anyLocked(selBlocks())) g.insertAdjacentHTML('beforeend', `<span class="fe-lock">${LOCK_ICON}</span>`);
    g.style.zIndex = '999999';
    for (const dir of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) {
      const h = doc.createElement('div');
      h.className = 'fe-handle';
      h.dataset.dir = dir;
      g.append(h);
    }
    feEl(sel.sid).append(g);
  }
}

// ---------- floating block toolbar (U4) ----------
const toolbar = $('block-toolbar');
function zInfo(sid, b) {
  const L = lay(b);
  const hit = (a, o) => a[0] < o[2] && o[0] < a[2] && a[1] < o[3] && o[1] < a[3];
  // A pin in the section, in this layout, counts every block as if it overlapped (TOOLBARS.json zButtons).
  const pinned = S(sid).blocks.some((o) => o.layout[bp]?.sticky);
  const over = S(sid).blocks.filter((o) => o !== b && o.layout[bp] && (pinned || hit(L.area, o.layout[bp].area)));
  const stack = phoneStack(sid);
  return { overlaps: over.length > 0, above: over.some((o) => o.layout[bp].z > L.z), below: over.some((o) => o.layout[bp].z < L.z), first: stack[0] === b, last: stack[stack.length - 1] === b };
}
let groupAlignOpen = false;
let vAlignOpen = null; // The block whose toolbar menu is open: barMenu says which.
let barMenu = 'align'; // align, stackopts or halign (toolbar.js BAR_MENUS).
// Group Move Forward and Backward (parity/findings/GROUPRESIZE.json): is a block outside the group
// above its top one or below its bottom one? The oracle's case is one block above a group of two.
function groupZ(sid, ids) {
  // ids.includes(o.id) from one Set of the group (group-has.js), not a scan of the group per block.
  const inIds = hasId(ids);
  const inside = S(sid).blocks.filter((o) => inIds(o)).map((o) => lay(o).z);
  const outside = S(sid).blocks.filter((o) => !inIds(o)).map((o) => lay(o).z);
  // A block between the members counts both ways (CAP-GROUPFORWARD.json).
  const between = outside.some((z) => z > Math.min(...inside) && z < Math.max(...inside));
  // Forward and Backward show when a member overlaps a block outside the group; overlaps inside it don't count (CAP-GROUPBAR.json).
  // A pin doesn't count for a group, inside it or outside, though it does for one block (CAP-X8PIN.json, CAP-X8PIN2.json, desktop).
  const others = S(sid).blocks.filter((o) => !inIds(o) && o.layout[bp]), members = S(sid).blocks.filter((o) => inIds(o));
  const shows = others.length > 0 && members.some((m) => others.some((o) => overlaps(lay(m).area, o.layout[bp].area)));
  return { shows, above: between || outside.some((z) => z > Math.max(...inside)), below: between || outside.some((z) => z < Math.min(...inside)) };
}
// The next block outside the group crosses it, and the z values stay the same set: 1, 2, 3 with
// the group on 1 and 2 becomes group 2, 3 and the other block 1.
function groupZSwap(sid, ids, up) {
  const all = S(sid).blocks.map((o) => lay(o)).sort((a, b) => a.z - b.z);
  // ids.includes(o.id) and members.includes(L) from one Set each (group-has.js).
  const inIds = hasId(ids);
  const members = S(sid).blocks.filter((o) => inIds(o)).map((o) => lay(o)), inMembers = hasItem(members);
  const zs = all.map((L) => L.z);
  const top = Math.max(...members.map((L) => L.z)), bottom = Math.min(...members.map((L) => L.z));
  const out = (L) => !inMembers(L);
  // With none beyond the group, a block between the members crosses: the lower member passes it
  // going forward (CAP-GROUPFORWARD.json), the upper one going backward (CAP-GROUPBACKWARD.json).
  const other = up ? all.find((L) => L.z > top && out(L)) || all.find((L) => L.z > bottom && out(L)) : [...all].reverse().find((L) => L.z < bottom && out(L)) || [...all].reverse().find((L) => L.z < top && out(L));
  if (!other) return;
  const rest = all.filter((L) => L !== other);
  const at = rest.findIndex((L) => inMembers(L));
  const lastAt = rest.length - 1 - [...rest].reverse().findIndex((L) => inMembers(L));
  rest.splice(up ? at : lastAt + 1, 0, other);
  rest.forEach((L, k) => { L.z = zs[k]; });
}
function placeGroupToolbar() {
  const g = doc.querySelector('.fe-indicator.is-group');
  if (!g) { toolbar.hidden = true; return; }
  const z = groupZ(sel.sid, [sel.bid, ...sel.more]);
  const gb = [sel.bid, ...sel.more].map((id) => B(sel.sid, id)).filter(Boolean);
  const size = gb.length ? sizeOfArea(boxOf(gb.map((o) => lay(o).area)), bp) : null; // the size chip reads the group's box (toolbar-size.js)
  const key = `group|${sel.bid}|${sel.more.join(',')}|${groupAlignOpen}|${z.shows}|${z.above}|${z.below}|${bp}|${size?.w}x${size?.h}`;
  if (toolbar.dataset.key !== key) { toolbar.innerHTML = groupToolbarHtml(groupAlignOpen, z, bp === 'mobile', sel.more.length + 1, size); toolbar.dataset.key = key; }
  positionBlockToolbar(g.getBoundingClientRect(), true);
}
function placeToolbar() {
  if (marquee) { toolbar.hidden = true; return; }
  toolbar.classList.toggle('is-group', !!sel?.more?.length);
  if (sel?.more?.length && !gesture?.type?.match(/move|resize/) && !(editing && !editing.soft) && doc && !document.body.classList.contains('is-preview')) { placeGroupToolbar(); return; }
  if (!sel || sel.more?.length || gesture?.type === 'move' || gesture?.type === 'resize' || (editing && !editing.soft) || !doc || designOpen === sel.bid) { toolbar.hidden = true; return; }
  const b = B(sel.sid, sel.bid);
  const el = blockEl(sel.bid);
  if (!b || !el) { toolbar.hidden = true; return; }
  const z = zInfo(sel.sid, b);
  // A stack child picked from Layers has no grid place of its own, so no size chip (toolbar-size.js).
  const inStack = !!parentStack(sel.sid, sel.bid);
  const align = { current: lay(b).justify || 'flex-start', open: vAlignOpen === sel.bid, menu: barMenu, stackDir: stackAxes(b, bp).direction, hAlign: b.halign || 'center', hNamed: b.type === 'image', popover: barPopover(), size: inStack || !lay(b)?.area ? null : sizeOfArea(lay(b).area, bp) };
  const key = `${sel.bid}|${bp}|${JSON.stringify(z)}|${b.buttonStyle || ""}|${b.fit || ''}|${b.video?.src ? 1 : ''}|${JSON.stringify(align)}`;
  if (toolbar.dataset.key !== key) {
    toolbar.innerHTML = toolbarHtml(toolbarItems(b.type === 'shape' && b.label ? 'stand-in' : b.type, bp, z, !!b.fit, inStack), z, align);
    markLinkBar();
    toolbar.dataset.key = key;
    // The menu sits 4px under the bar, centred on the button.
    const vm = toolbar.querySelector('.tb-vmenu');
    if (vm) vm.style.left = `${toolbar.querySelector(`[data-tb="${vm.dataset.for}"]`).offsetLeft + 18 - 62}px`;
    // The style button names the current style (BUTTONSTYLE.json).
    const sb = toolbar.querySelector('[data-tb="primary"]');
    if (sb && b.buttonStyle) { const n = b.buttonStyle[0].toUpperCase() + b.buttonStyle.slice(1); sb.setAttribute('aria-label', n); sb.querySelector('.tb-text').textContent = n; }
  }
  const r = el.getBoundingClientRect();
  positionBlockToolbar(b.type === 'text' ? { left: r.left, top: r.top, bottom: Math.max(r.bottom, r.top + el.scrollHeight) } : r, false, b.type);
}
function positionBlockToolbar(rect, group, kind) {
  toolbar.hidden = false;
  const fr = frame.getBoundingClientRect(), st = stage.getBoundingClientRect(), tq = toolbar.getBoundingClientRect();
  const barWidth = Math.max(tq.right, toolbar.querySelector('.tb-size')?.getBoundingClientRect().right ?? 0) - tq.left;
  // A phone's bar stands beside the phone when it fits there, its size chip too.
  const phone = bp === 'mobile' && (group || besidePhone(fr, st, barWidth));
  const inset = group ? (phone ? 1 : 7) : 0; // CAP-GROUPBAR.json
  const pin = group || kind !== 'text';
  const anchor = toolbarPosition(fr, st, rect, phone, -Infinity, pin);
  const left = anchor.left - inset;
  // Only a bar across the notice needs to move down. Count the size chip and the slide at the stage's right edge.
  const x = toolbarLeft(left, barWidth, st);
  const n = document.querySelector('.draft-bar')?.getBoundingClientRect();
  const overlaps = n?.height && x < n.right - st.left && x + barWidth > n.left - st.left;
  const p = overlaps ? toolbarPosition(fr, st, rect, phone, noticeClear(st, n) + (group ? 7 : 0), pin) : anchor;
  toolbar.style.left = `${left}px`;
  // The group's first button stops at the same y as one block's (CAP-GROUPBARTOP.json, CAP-PHONEBAR.json).
  toolbar.style.top = `${group ? Math.max(p.top - 7, fr.top - st.top + 22) : p.top}px`;
  avoidSectionButtons();
}
// Ours (scout 18): an unsaved-draft notice still up floats over the canvas's top (draft-keep.js, z-index 70), and at 768
// it lay over the first section's Add Block, Drag and Lock, and at 900 over Lock. Where it lies over the section's top
// buttons, the left pair (Layers and Add Block) or the card with Drag and Lock beside it comes 8 px under it (noticeClear),
// each group whole, so every button can be pressed. L holds the parts' places in the stage, as placeChrome set them; across,
// a part reaches as far as its buttons do (Drag and Lock stand left of the card). With no notice nothing moves.
function chromeClearOfNotice(L) {
  const st = stage.getBoundingClientRect(), n = document.querySelector('.draft-bar')?.getBoundingClientRect();
  if (!n?.height) return;
  const clear = noticeClear(st), left = n.left - st.left, right = n.right - st.left;
  for (const group of [['layers', 'add-block'], ['card']]) {
    const parts = group.map((p) => [p, chrome.querySelector(`[data-sc-part="${p}"]`)]).filter(([p, node]) => L[p] && node?.offsetWidth);
    const across = (node) => [node, ...node.querySelectorAll('button, [role="button"]')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect());
    if (!parts.some(([p, node]) => L[p].top < clear && across(node).some((q) => q.left - st.left < right && q.right - st.left > left))) continue;
    const dy = clear - Math.min(...parts.map(([p]) => L[p].top));
    for (const [p, node] of parts) { L[p].top += dy; node.style.top = `${L[p].top}px`; }
  }
}
// Keep the measured anchors unless the bar covers Layers or Add Block. Then, in order: beside those buttons, just above
// them, or under the selection box the user sees, each only inside the frame's visible part and off the selection and
// the buttons; with none of these the bar keeps its anchor. The section buttons keep their own places. The size chip
// stays inside the stage: the bar slides left for it, and on a stage too narrow for both it sits under the bar's end.
// Every box is read against #stage (getBoundingClientRect), the bar's own coordinates.
const BAR_GAP = 8, BAR_EDGE = 8;
function toolbarLeft(left, width, st) {
  const maxLeft = st.width - BAR_EDGE - width;
  return left > maxLeft ? Math.max(maxLeft, BAR_EDGE) : left;
}
function avoidSectionButtons() {
  if (toolbar.hidden) return;
  toolbar.style.translate = '';
  toolbar.classList.remove('is-chip-under');
  const st = stage.getBoundingClientRect(), fr = frame.getBoundingClientRect();
  const rel = (q, dx = 0, dy = 0) => ({ left: q.left + dx - st.left, right: q.right + dx - st.left, top: q.top + dy - st.top, bottom: q.bottom + dy - st.top });
  const meet = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const size = toolbar.querySelector('.tb-size');
  const span = () => [toolbar, size].filter(Boolean).map((o) => rel(o.getBoundingClientRect()))
    .reduce((a, b) => ({ left: Math.min(a.left, b.left), right: Math.max(a.right, b.right), top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom) }));
  let box = span();
  if (size && box.right - box.left > st.width - 2 * BAR_EDGE) { toolbar.classList.add('is-chip-under'); box = span(); }
  const width = box.right - box.left, height = box.bottom - box.top;
  const at = (left, top) => ({ left, top, right: left + width, bottom: top + height });
  const home = at(toolbarLeft(box.left, width, st), box.top);
  const buttons = chrome.hidden ? [] : [...chrome.querySelectorAll('[data-sc-part="layers"], [data-sc-part="add-block"]')]
    .filter((o) => o.offsetWidth).map((o) => rel(o.getBoundingClientRect()));
  let place = home;
  if (buttons.some((b) => meet(home, b))) {
    // The selection as drawn: its ring, or the block's own content when that runs past the ring.
    const group = toolbar.classList.contains('is-group');
    const el = group ? null : blockEl(sel.bid);
    const ring = group ? doc.querySelector('.fe-indicator.is-group')
      : el?.querySelector(':scope > .fe-indicator.is-kid') || feEl(sel.sid)?.querySelector(':scope > .fe-indicator:not(.is-member):not(.is-hover)');
    const boxes = [ring, el].filter((o) => o?.getClientRects().length).map((o) => {
      const q = rel(o.getBoundingClientRect(), fr.left, fr.top);
      return o === el ? { ...q, bottom: Math.max(q.bottom, q.top + o.scrollHeight) } : q;
    });
    const n = document.querySelector('.draft-bar')?.getBoundingClientRect();
    const noticeBox = n?.height ? { ...rel(n), bottom: noticeClear(st, n) } : null;
    const view = { top: Math.max(fr.top, st.top) - st.top, bottom: Math.min(fr.bottom, st.bottom) - st.top };
    const row = buttons.filter((b) => b.top < home.bottom && b.bottom > home.top);
    const fits = (p) => p.left >= 0 && p.right <= st.width - BAR_EDGE && p.top >= view.top && p.bottom <= view.bottom
      && !(noticeBox && meet(p, noticeBox)) && !buttons.some((b) => meet(p, b)) && !boxes.some((b) => meet(p, b));
    const beside = at(Math.max(...row.map((b) => b.right)) + BAR_GAP, home.top);
    const above = at(home.left, Math.min(...row.map((b) => b.top)) - BAR_GAP - height);
    const below = at(home.left, Math.max(...row.map((b) => b.bottom), ...boxes.map((b) => b.bottom)) + BAR_GAP);
    place = [beside, above, below].find(fits) || home;
  }
  const dx = place.left - box.left, dy = place.top - box.top;
  toolbar.style.translate = dx || dy ? `${dx}px ${dy}px` : '';
}
// The Edit panel of block b, opened by the toolbar's Edit or a double-click (dblclick-edit.js); first: the focus on its
// first control, not the panel. A button's Edit panel opens on Content (parity/findings/BUTTONEDIT.json).
let dblPanel = null; // the block whose panel a double-click opened: Escape closes it and keeps the block
function openEdit(b, first = false) {
  dblPanel = first ? b.id : null;
  if (dialogOf(b)) { designOpen = b.id; dlgTab = dialogOf(b).tabs?.[0] || null; updateUi(); return; } // T12's older dialogs (dialogs.js)
  bgKeysFresh(); // the Background switch's first Space or Enter does nothing (stroke-keys.js)
  // Edit opens on the tab this block kind's panel (a panel stand-in by its name) last showed, kept for the session; none yet: the type's first (CAP-T15EDITTAB.json).
  // It opens with the focus on the panel, a dialog labelled 'Block Editor Form' (CAP-T12TABEND.json 'opened', a Scrolling and a Text
  // block, R1 and R2 alike). Not read: Edit pressed by a key, another block kind, a ring on the panel (ours draws none).
  kidSizeOpen = null; designOpen = b.id; designTab = editTab(b, tabOfType, standinPanelOf); updateUi();
  if (blockPanel.hidden) return;
  const target = first ? firstControl(blockPanel) : blockPanel;
  // The click was inside the canvas iframe. The shell can still be in keyboard focus mode.
  if (first && target.matches('[data-btab]')) {
    target.dataset.pointerFocus = '';
    const clear = () => { delete target.dataset.pointerFocus; };
    target.addEventListener('blur', clear, { once: true });
    target.addEventListener('keydown', clear, { once: true });
  }
  target.focus({ preventScroll: true });
}
toolbar.addEventListener('mousedown', (e) => e.preventDefault());
// The size chip is a span with role button (toolbar-size.js): Enter or Space presses it, as on a button.
toolbar.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-tb="size"]')) { e.preventDefault(); e.stopPropagation(); e.target.click(); }
  if (e.target.matches?.('[data-tb="primary"]')) styleKeys.onButtonKey(e); // the Button's style menu (button-style-keys.js)
});
toolbar.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-tb], [data-tb="size"]');
  if (!btn || !sel || btn.classList.contains('is-off')) return;
  const act = btn.dataset.tb;
  const { sid, bid } = sel;
  if (act === 'size') { openPosition(sid, [bid, ...(sel.more || [])], 'width'); return; } // nothing written until Apply
  if (!/^(align|stackopts|halign|valign:.*|sopt:.*|halign:.*)$/.test(act) && vAlignOpen) { vAlignOpen = null; placeToolbar(); }
  if (sel.more?.length) {
    // The group toolbar.
    if (act === 'align-menu') { groupAlignOpen = !groupAlignOpen; placeToolbar(); return; }
    groupAlignOpen = false;
    const before = JSON.stringify(model);
    const ids = [bid, ...sel.more];
    if ((/^(gremove|align:|distribute:|match:|swap$|center-section$)/.test(act) || blocksStack(act)) && anyLocked(ids.map((id) => B(sid, id)))) { note(sayLocked()); return; }
    if (act === 'gremove') { removeSel(); return; } // the Delete key's path: removeOne, the note with its Undo, 'Removed 2 blocks'
    if (act === 'stack') stackBlocks();
    if (act === 'z+' || act === 'z-') groupZSwap(sid, ids, act === 'z+');
    if (act.startsWith('align:')) alignGroup(act.slice(6));
    if (act.startsWith('distribute:')) distributeGroup(act.slice(11));
    if (act.startsWith('match:')) matchGroup(act.slice(6));
    if (act === 'swap') swapGroup();
    if (act === 'center-section') centerInSection(sid, ids);
    if (act === 'gduplicate') duplicateSel(sid, ids);
    renderSectionDom(sid);
    commit(before, act === 'swap' ? `Swapped ${ids.length} blocks` : `${btn.getAttribute('aria-label')} on ${ids.length} blocks`);
    return;
  }
  const b = B(sid, bid);
  if (act === 'write') { startTextEdit(sid, bid); placeToolbar(); return; }
  if (act === 'edit') { openEdit(b); return; } // the double-click's path too (dblclick-edit.js)
  // The toolbar link button opens the same link editor, centred under the button and 7px
  // below it (measured 2026-11-04 on the oracle demo button). Where it and its list do not fit below, it turns over to end
  // 7px above the button and the block, whichever is higher, so it covers neither (fitLinkPop).
  if (act === 'link' && (b.type === 'button' || b.type === 'stack' || b.type === 'image')) {
    // A press on it with the editor open only closes it (CAP-E7REOPEN2.json).
    if (linkBarClosed) { linkBarClosed = false; btn.focus(); return; }
    openLinkPopover(b, (st) => { const r = (toolbar.querySelector('[data-tb="link"]') || btn).getBoundingClientRect(), q = blockEl(b.id)?.getBoundingClientRect(), fr = frame.getBoundingClientRect(); return { left: Math.max(8, r.left + r.width / 2 - 160 - st.left), top: r.bottom + 7 - st.top, above: Math.min(r.top, q ? fr.top + q.top : r.top) - 7 - st.top }; }, null, true); return;
  }
  // Pin (parity/findings/PIN.json): the first click pins to the top with no offset, in the layout
  // on screen, and opens the popover; one undo step. After Remove Pin it pins again where the pin was,
  // each option's offset kept (CAP-U4UNPIN.json, CAP-U4REPIN.json: Center 3vh back on Center, Top 5vh back on Top).
  if (act === 'pin') {
    if (!pinPop.hidden) { pinPop.hidden = true; return; } // A second click closes it and leaves the pin.
    if (!lay(b).sticky) { const before = JSON.stringify(model); lay(b).sticky = lay(b).unpinned || { anchor: 'top', offset: 0 }; delete lay(b).unpinned; renderSectionDom(sid); commit(before, `Pinned ${bid}`); }
    openPin(sid, bid);
    return;
  }
  // Align Vertically (parity/findings/TOOLBARS.json alignMenu): a menu of three that stays open
  // after a pick, one undo step each, in the layout on screen.
  if (act === 'align' || act === 'stackopts' || act === 'halign') { pinPop.hidden = true; setTbTip(null); vAlignOpen = vAlignOpen === bid && barMenu === act ? null : bid; barMenu = act; placeToolbar(); return; }
  if (act.startsWith('sopt:')) {
    if (blocksStack(act) && anyLocked([b, ...(b.children || [])])) { note(sayLocked()); return; }
    const v = act.slice(5), before = JSON.stringify(model);
    if (v === 'unstack') { vAlignOpen = null; unstack(sid, b); } else b.direction = v;
    renderSectionDom(sid);
    commit(before, `${btn.getAttribute('aria-label')} on ${bid}`);
    placeToolbar();
    return;
  }
  if (act.startsWith('halign:')) {
    const before = JSON.stringify(model);
    b.halign = act.slice(7);
    renderSectionDom(sid);
    commit(before, `${btn.getAttribute('aria-label')} on ${bid}`);
    placeToolbar();
    return;
  }
  if (act.startsWith('valign:')) {
    const v = act.slice(7), L = lay(b);
    if (L.justify === v && L.align === v) return;
    const before = JSON.stringify(model);
    L.justify = v; L.align = v;
    renderSectionDom(sid);
    commit(before, `${btn.getAttribute('aria-label')} on ${bid}`);
    return;
  }
  if (act === 'primary' && b.type === 'button') {
    const m = $('button-style-menu');
    if (!m.hidden) { m.hidden = true; markLinkBar(); return; }
    m.innerHTML = buttonStyleMenuHtml(b.buttonStyle || 'primary');
    placeStyleMenu();
    m.dataset.sid = sid; m.dataset.bid = bid; m.hidden = false;
    markLinkBar();
    return;
  }
  const before = JSON.stringify(model);
  if (act === 'z+' || act === 'z-') zSwap(sid, b, act === 'z+');
  if ((act === 'up' || act === 'down') && !moveInStack(sid, b, act === 'up')) return;
  if (act === 'duplicate') duplicateBlock(sid, bid);
  if (act === 'remove' && anyLocked([b])) { note(sayLocked()); return; }
  if (act === 'remove') { removeOne(sid, bid); sel = null; }
  renderSectionDom(sid);
  commit(before, `${btn.getAttribute('aria-label')} on ${bid}`);
  if (act === 'remove') removedNote.show('Removed 1 block');
});
// Alt+F10 focuses a selected block's toolbar, or the group's, for the keys (bar-keys.js); after the click above, so a redrawn bar keeps the focus.
const barKeys = blockToolbarKeys({ bar: toolbar, block: () => sel && blockEl(sel.bid) });

// A scroll alone lets the selection go once it is wholly out of the canvas: above (973 px, CAP-U9B1.json, S) or below,
// one block or a group, and a Text being typed in, whose edit closes; each read twice, predictions pushed first
// (CAP-U9OFF.json). A press alone changes nothing until the let go (CAP-U9B1.json, P). Partly in view it stays
// (CAP-GROUPBARTOP.json, CAP-PHONEBAR.json, its bottom 180 and 50 below the top). Wholly out is the line between the reads,
// inferred; a group partly out, and the Text's words after its edit closes, are not read (ours keeps the words).
function letGoOutOfView() {
  if (!sel || (gesture && gesture.type !== 'pending')) return;
  const H = win.innerHeight, out = (id) => { const q = blockEl(id)?.getBoundingClientRect(); return !!q && (q.bottom <= 0 || q.top >= H); };
  if (![sel.bid, ...(sel.more || [])].every(out)) return;
  // A Text being typed in lets go too, but its edit stays open: the bar and the frame's selection go, the keys still type
  // (at its start, the frame scrolling to show it) and undo and redo step it (CAP-Y2REDOPULL2.json part S, CAP-Y2REDOPULL.json).
  if (editing && !editing.soft) { editing.barGone = true; win.getSelection().removeAllRanges(); renderTextBar(); }
  select(null);
}
// Shift-click, Shift+Enter and Shift+Space: the block joins the selection, or leaves it if in it. In another section, or
// with nothing picked, it starts a new selection (X8).
function shiftPick(sid, bid) {
  if (!sel || sel.sid !== sid) { select({ sid, bid }); return; }
  const ids = [sel.bid, ...(sel.more || [])];
  const next = ids.includes(bid) ? ids.filter((x) => x !== bid) : [...ids, bid];
  select(next.length ? { sid, bid: next[0], more: next.slice(1) } : null);
}
function select(next) {
  // A Scrolling item's Text left by a press on the canvas: its step is taken before the selection moves (scrolling-panel.js).
  if (document.activeElement?.matches?.('#block-panel [data-scr-text]')) document.activeElement.blur();
  if (unsettled && (next?.sid !== unsettled.sid || next?.bid !== unsettled.bid)) settleTextRows();
  if (next) sectionMulti?.clear(); // a press on a block lets picked sections go (section-multi.js)
  // The Align Group menu belongs to the group it opened on: another selection, or none, starts with it shut. Left open, the next
  // group's Align Group press shut it instead of opening it.
  const ids = (s) => (s ? [s.sid, s.bid, ...(s.more || [])].join() : '');
  if (ids(next) !== ids(sel)) groupAlignOpen = false;
  sel = next;
  selMoved(sel, () => JSON.stringify(model)); // the selection a next step was made from (undo-select.js)
  if (!boxUp) leftRings = null;
  drawSelection();
  updateUi();
  keepPlace(); // a reload selects it again (reload-place.js)
}

// ---------- geometry ----------
function measure(fe) {
  const cs = win.getComputedStyle(fe);
  const r = fe.getBoundingClientRect();
  const cg = parseFloat(cs.columnGap) || 0;
  const rg = parseFloat(cs.rowGap) || 0;
  const cols = cs.gridTemplateColumns.split(' ').map(parseFloat);
  const rows = cs.gridTemplateRows.split(' ').map(parseFloat);
  const colStart = [];
  let x = r.left;
  for (const w of cols) {
    colStart.push(x);
    x += w + cg;
  }
  const colEnd = cols.map((w, i) => colStart[i] + w);
  const rowMin = Math.min(...rows);
  return { r, cols, rows, cg, rg, colStart, colEnd, rowMin, pitch: rowMin + rg };
}

// Rows a block needs so its content fits without stretching a row.
// The form on the page, not the copy a Lightbox holds to open.
const FORM_ON_PAGE = '.fe-form:not(.form-lightbox .fe-form)';
function contentRows(b, m, normalizing = false, widthPull = false, exact = false) {
  // Content that follows the width (STANDINS.json). A pull that changes the width lets it run over by
  // less than the gap until the next gesture; one that changes only the height does not.
  // A stand-in with a phone height counts it there, as one whose content follows the width (CAP-68PULL.json).
  if (b.standin || (b.phoneHeight && bp === 'mobile')) {
    const c = blockEl(b.id)?.querySelector('.sqs-block-content');
    if (!c) return 1;
    // A Quote's padding sits around its content box and still takes rows (CAP-75QUOTE.json).
    const o = win.getComputedStyle(c.parentElement), h = c.getBoundingClientRect().height + parseFloat(o.paddingTop) + parseFloat(o.paddingBottom);
    if (exact) return (h + m.rg) / m.pitch;
    // An Instagram runs over by up to 0.13 of a row before it takes another: more than 0.106, less than 0.16 (CAP-X6DESKROWS.json).
    // A stand-in's phone height the same (CAP-X6PHONEROWS.json: OpenTable keeps 8 rows at 8.03, Menu 31 at 31.09).
    const give = b.standin === 'instagram' || (b.phoneHeight && bp === 'mobile') ? 0.13 : 0.02;
    return Math.max(1, widthPull ? Math.ceil(h / m.pitch) : Math.ceil((h + m.rg) / m.pitch - give));
  }
  if (b.type === 'shape' || b.type === 'image' || b.type === 'line' || b.type === 'map') return 1; // free down to 1 row (BLOCKTYPES.json)
  // A form: the least rows that hold it, with no give (FORMFIELDS.json, blockFits).
  // A form taller than its block stretches the grid's rows, so the pitch is read with the form out of it.
  if (b.type === 'form') {
    const f = blockEl(b.id)?.querySelector(formView(b, bp).lightbox ? '.lightbox-handle-wrapper' : FORM_ON_PAGE);
    if (!f) return 1;
    const h = f.getBoundingClientRect().height;
    f.style.display = 'none';
    const free = measure(f.closest('.fluid-engine'));
    f.style.display = '';
    return Math.max(1, Math.ceil((h + free.rg) / free.pitch));
  }
  if (b.type === 'code' || b.type === 'embed' || b.type === 'markdown') return Math.max(1, codeRowsFor(codeHeight(b), m));
  const root = blockEl(b.id);
  // Alone on a phone a new Accordion stretches every row, so the pitch is read with it out, as a form's is (CAP-X6FLOORSPHONE.json).
  if (b.type === 'accordion') {
    const list = root?.querySelector('.accordion-items-container');
    if (!list) return 1;
    const h = list.offsetHeight;
    list.style.display = 'none';
    const free = measure(list.closest('.fluid-engine'));
    list.style.display = '';
    return Math.max(1, Math.ceil((h + free.rg) / free.pitch - 0.02));
  }
  // A Fit button in the view on screen: its height is its own (BUTTONDESIGN.json).
  const fit = b.type === 'button' ? [...(root?.querySelectorAll('.sqs-block-button-container:not(.sqs-stretched)') || [])].find((e) => e.offsetHeight) : null;
  // Fill resizes down to 1 row even when its text wraps; normalize still keeps the text (CAP-NORMALIZE.json).
  if (b.type === 'button' && !fit && !normalizing) return 1;
  const c = fit || root?.querySelector('.accordion-items-container, .sqs-block-video-placeholder--empty, .native-video-player') || root?.querySelector('.sqs-block-content');
  if (!c) return 1;
  // A text block's stroke counts: it sits outside the text (BLOCKDESIGN.json).
  const outer = b.type === 'text' ? root.querySelector('.sqs-block') : null, edge = outer ? outer.offsetHeight - outer.clientHeight : 0;
  if (exact) return (c.offsetHeight + edge + m.rg) / m.pitch;
  return Math.max(1, Math.ceil((c.offsetHeight + edge + m.rg) / m.pitch - 0.02));
}

// Remove row stretch: measure every block in pixels and convert back to
// grid lines on uniform rows. Same idea as the Squarespace engineering post:
// it runs at the start of a drag or keyboard move.
// Like the oracle (trace T0001): normalization is not an undo step, and it does
// not mark a saved page as changed. Callers take their undo snapshot after it.
// keep: blocks that keep their rows though their content needs a little more (a Text under half a row over after a group
// narrowing, storedRows).
function normalize(sid, keep = null) {
  const wasClean = JSON.stringify(model) === savedJson;
  const fe = feEl(sid);
  const m = measure(fe);
  const stretched = m.rows.filter((h) => h > m.rowMin + 0.5).length;
  if (!stretched) return 0;
  const s = S(sid);
  const top = m.r.top;
  let moved = 0;
  const next = s.blocks.map((b) => {
    // A block hidden in this view is display:none, so it has no rect: it keeps its area.
    if (lay(b).hidden) return lay(b).area;
    const br = blockEl(b.id).getBoundingClientRect();
    const a = lay(b).area;
    const r0 = Math.max(1, Math.round((br.top - top) / m.pitch) + 1);
    // A block keeps its rows and grows only if its content needs more (CAP-NORMALIZE.json): a heading
    // or a shape in stretched rows does not take their height.
    const n = keep?.has(b.id) ? a[2] - a[0] : Math.max(a[2] - a[0], contentRows(b, m, true));
    return [r0, a[1], r0 + n, a[3]];
  });
  s.blocks.forEach((b, i) => {
    if (!same(lay(b).area, next[i])) moved++;
    lay(b).area = next[i];
  });
  s.rows[bp] = Math.max(Math.ceil((m.r.height + m.rg) / m.pitch - 0.02), ...next.map((a) => a[2] - 1));
  if (wasClean) savedJson = JSON.stringify(model);
  renderSectionDom(sid);
  note(`Normalized ${stretched} stretched rows, ${moved} blocks remapped`);
  return stretched;
}

// Flags the oracle sets during a gesture (traces T0004 to T0007): blocks next to or
// overlapping the target get data-is-near-dragged-block; during a resize, blocks with
// the same width or height get data-is-matching-width / -height. "Next to" is within
// 2 tracks, the closest gap seen flagged (T0004).
// parity/findings/GUIDES.json: during a resize a near block gets a faint ring, a same-size block
// and the target a yellow bar; a drag draws neither, although the flags are the same.
function flagNeighbours(g, t) {
  const s = S(g.sid);
  let anyW = false, anyH = false;
  for (const o of s.blocks) {
    const el = blockEl(o.id);
    if (!el) continue;
    const a = lay(o).area;
    const mine = o.id === g.bid || g.members?.includes(o.id);
    const gapC = Math.max(a[1] - t[3], t[1] - a[3], 0);
    const gapR = Math.max(a[0] - t[2], t[0] - a[2], 0);
    // parity/findings/NEAR.json: near when both gaps are at most 1 line. The dragged block has the
    // same rule, from where it started: near on a short drag (T0004), not on a far one (T0010).
    el.dataset.isNearDraggedBlock = String(gapC <= 1 && gapR <= 1);
    const resizing = g.type === 'resize' || g.type === 'gresize';
    el.dataset.isMatchingWidth = String(!mine && resizing && a[3] - a[1] === t[3] - t[1]);
    el.dataset.isMatchingHeight = String(!mine && resizing && a[2] - a[0] === t[2] - t[0]);
    const w = el.dataset.isMatchingWidth === 'true', h = el.dataset.isMatchingHeight === 'true';
    anyW ||= w; anyH ||= h;
    const marks = g.marks?.[o.id];
    if (marks) setMarks(marks, { near: !mine && gapC <= 1 && gapR <= 1, w, h });
  }
  setMarks(g.tind, { w: anyW, h: anyH });
  markSpacing(g, t);
  if (gridShown()) boldNumbers(feEl(g.sid), t); // Show Grid: the held block's columns and rows in bold
  // The target's size in columns and rows, and for a move where it lands (gesture-badge.js).
  showSizeBadge(g.tind, t, g.type === 'move');
  // The center line turns solid yellow when the target is centered (GUIDES.json).
  // A held block sets this itself in updateMove, from where it is and not from its target.
  if (g.type !== 'move') g.line?.classList.toggle('is-centered', t[1] + t[3] === 2 * centerLine());
}

// Gaps from the target (a group's box) equal to another gap are marked; the held blocks are not measured (drag-spacing.js).
function markSpacing(g, t) {
  const held = new Set([g.bid, ...(g.members || []), ...(g.more || []).map((o) => o.id)]);
  showSpacing(feEl(g.sid), t, S(g.sid).blocks.filter((o) => !held.has(o.id)).map((o) => lay(o).area));
}

function setMarks(el, { near = false, w = false, h = false }) {
  if (!el) return;
  el.classList.toggle('is-near', near);
  el.classList.toggle('is-match-w', w);
  el.classList.toggle('is-match-h', h);
}

// A layer with the marks of GUIDES.json: two nested borders and four end ticks.
function marksLayer(fe, cls, area, z) {
  const el = layer(fe, `fe-marks ${cls}`, area, z);
  el.innerHTML = '<i class="fe-marks-in"></i><i class="fe-tick is-l"></i><i class="fe-tick is-r"></i><i class="fe-tick is-t"></i><i class="fe-tick is-b"></i>';
  return el;
}

function clearFlags(sid) {
  clearSizeBadge(feEl(sid));
  clearSpacing(feEl(sid));
  for (const el of feEl(sid).querySelectorAll(':scope > .fe-block')) {
    el.dataset.isNearDraggedBlock = 'false';
    el.dataset.isMatchingWidth = 'false';
    el.dataset.isMatchingHeight = 'false';
  }
}

// Auto-scroll (G7, parity/findings/AUTOSCROLL.json): the oracle scrolls the frame in 10px
// steps about every 70ms while the pointer is within 60px of the bottom edge (40px of the
// top on desktop), and stops once the pointer plus the scroll since the drag began would be outside the
// window. So a pointer held d px from the edge scrolls the next multiple of 10 above d, and a
// pointer outside the window scrolls nothing (trace T0013).
// CAP-A2RESIZEAHEAD g4: the phone drag ends about 54px from the top and lands
// one row beyond the pointer travel. Infer the same band at both phone edges.
const EDGE_BOTTOM = 60;
const EDGE_TOP_DESKTOP = 40;
const SCROLL_STEP = 10;
const SCROLL_EVERY = 70; // ms
function autoScroll(g) {
  if (g.scrolling) return;
  g.scrolling = true;
  if (g.scroll0 == null) g.scroll0 = win.scrollY;
  const topEdge = bp === 'mobile' ? EDGE_BOTTOM : EDGE_TOP_DESKTOP;
  const tick = () => {
    if (gesture !== g || !g.lastEvent) { g.scrolling = false; return; }
    const y = g.lastEvent.clientY;
    const h = win.innerHeight;
    const moved = win.scrollY - g.scroll0;
    let dir = 0;
    if (y <= h && h - y <= EDGE_BOTTOM && y + moved <= h) dir = 1;
    else if (y >= 0 && y <= topEdge && y + moved >= 0) dir = -1;
    if (!dir) { g.scrolling = false; return; }
    win.scrollBy(0, dir * SCROLL_STEP);
    g.pageScrolled = true;
    updateMove(g.lastEvent);
    win.setTimeout(tick, SCROLL_EVERY);
  };
  // At once: a pointer that crosses the edge in one move still scrolls one step (CAP-LONGDRAG).
  tick();
}

// One SVG per row, drawn the oracle's way (parity/findings/MARKS.json, grid): a pattern one cell wide
// and one row tall, its rect 1px under the tile so the stroke fits on all four sides. rest: Show Grid's lines, no gesture's.
function showGrid(sid, rowCount, rest = false) {
  const fe = feEl(sid);
  fe.dataset.gridIsVisible = 'true';
  for (const el of fe.querySelectorAll('.fe-grid-row, .fe-grid-num, .fe-grid-guide')) el.remove();
  const cs = win.getComputedStyle(fe);
  const gap = parseFloat(cs.columnGap);
  const margin = Math.round(parseFloat(cs.gridTemplateColumns) + gap);
  const inset = 2 * margin - 1;
  const tile = (fe.clientWidth - inset + gap - 1) / COLS[bp];
  const cellH = measure(fe).rowMin - 1;
  const frag = doc.createDocumentFragment();
  for (let r = 1; r <= rowCount; r++) {
    const row = doc.createElement('div');
    row.className = gesture?.shownRows || gridShown() ? 'fe-grid-row' : 'fe-grid-row is-fresh';
    row.style.gridArea = `${r} / 1 / ${r} / -1`;
    const id = `fe-grid-${sid}-${r}`;
    row.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" style="height:100%;width:calc(100% - ${inset}px);position:absolute;left:${margin}px"><defs><pattern id="${id}" height="100%" width="${tile}px" patternUnits="userSpaceOnUse"><rect height="${cellH}px" width="${tile - gap - 1}px" x="0.5" y="0.5" rx="3" stroke-width="1" stroke="#B7B7B7" fill="#F2F2F240"></rect></pattern></defs><rect width="100%" height="100%" fill="url(#${id})"></rect></svg>`;
    frag.append(row);
  }
  fe.prepend(frag);
  // Show Grid numbers its columns and rows; a held block's are bold (grid-numbers.js).
  if (gridShown()) paintNumbers(fe, measure(fe), rowCount, gesture && !rest ? gesture.target : null, S(sid)?.guides);
  if (gesture && !rest) gesture.shownRows = rowCount;
}
const grid = bindShowGrid({ ids: () => model.sections.map((s) => s.id), fe: (sid) => (S(sid) && sectionEl(sid) ? feEl(sid) : null), rows: (sid) => S(sid).rows[bp], paint: (sid, n) => showGrid(sid, n, true), preview: () => document.body.classList.contains('is-preview'), held: () => (gesture?.type && gesture.type !== 'pending' ? gesture.sid : null) });
// Show Grid's guides (grid-guides.js): a press on a column or row number pins its guide or takes it away, Alt+press clears
// the section's guides; one undo step. Nothing else takes the press (no selection change, no marquee).
function pressGridNumber(e) {
  const hit = e.button === 0 && !gesture && gridShown() && !document.body.classList.contains('is-preview') ? numberPressed(e.target) : null;
  const s = hit && S(hit.sid);
  if (!s) return;
  e.preventDefault(); e.stopPropagation();
  if (editing) finishTextEdit();
  const before = JSON.stringify(model), next = pressGuide(s.guides, hit.axis, hit.n, e.altKey);
  if (next.length) s.guides = next; else delete s.guides;
  grid.redraw([hit.sid]);
  commit(before, e.altKey ? `Section ${hit.sid} guides cleared` : `Section ${hit.sid} guide on ${hit.axis} ${hit.n}`);
}
// Show Hidden Blocks (hidden-show.js): Display Block on a box is Layers' eye, one undo step.
const hiddenShow = bindShowHidden({ sections: () => model.sections, view: () => bp, fe: (sid) => (S(sid) && sectionEl(sid) ? feEl(sid) : null), name: (sid, bid) => (B(sid, bid) ? layerLabel(B(sid, bid)) : ''), title: (s) => sectionName(s, blockWords),
  show: (sid, bid) => { if (editing) finishTextEdit(); unhideBlock(sid, bid); }, preview: () => document.body.classList.contains('is-preview'), button: $('hidden-toggle') });
// Animations (anim-badges.js): a press on a block's mark picks it and opens its Edit panel on the Animation tab.
const animMarks = bindAnimMarks({ sections: () => model.sections, view: () => bp, fe: (sid) => (S(sid) && sectionEl(sid) ? feEl(sid) : null), lay: (b) => lay(b),
  siteAnim: () => siteAnimStyle(model.siteStyles), name: (b) => layerLabel(b), preview: () => document.body.classList.contains('is-preview'), button: $('anim-marks-toggle'),
  win: () => win, el: (bid) => blockEl(bid), styles: () => model.siteStyles, // Play all (anim-playall.js)
  open: (sid, bid) => { const b = B(sid, bid); if (!b) return; if (editing) finishTextEdit(); closeSectionPanel(); select({ sid, bid }); openEdit(b); designTab = 'Animation'; updateUi(); if (!blockPanel.hidden) blockPanel.focus({ preventScroll: true }); } });
// Changes (changes-view.js): the blocks that differ from the last Save, ringed; Revert Section on the chrome puts one section back.
const changes = bindChanges({ saved: () => savedJson, sections: () => model.sections, view: () => bp, fe: (sid) => (S(sid) && sectionEl(sid) ? feEl(sid) : null),
  preview: () => document.body.classList.contains('is-preview'), button: $('changes-toggle'), changed: () => placeChrome(),
  selected: (sid) => (sel?.sid === sid ? sel.bid : null), restore: (sid, bid) => revertBlockAt(sid, bid) });
// Notes (block-notes.js): words for the editors kept with a block as b.note, never published; each change one undo step.
const blockNotes = bindNotes({ model: () => model, block: (sid, bid) => S(sid) && B(sid, bid), fe: (sid) => (S(sid) && sectionEl(sid) ? feEl(sid) : null),
  area: (b) => (lay(b) && !lay(b).hidden ? lay(b).area : null), name: (sid, bid) => (B(sid, bid) ? layerLabel(B(sid, bid)) : ''), sectionName: (sid) => sectionName(S(sid), blockWords),
  selected: () => (sel ? { sid: sel.sid, bid: sel.bid } : null), preview: () => document.body.classList.contains('is-preview'), button: $('notes-toggle'),
  reveal: (sid, bid) => { if (editing) finishTextEdit(); select({ sid, bid }); blockEl(bid)?.scrollIntoView({ block: 'center' }); }, say: (t) => { note(t); sayProps(t); },
  change: (sid, bid, text) => { const b = S(sid) && B(sid, bid); if (!b) return; const before = JSON.stringify(model), label = setNote(b, text); if (!label) return; renderSectionDom(sid); commit(before, label); },
  tick: (sid, bid, on) => { const b = S(sid) && B(sid, bid); if (!b) return; const before = JSON.stringify(model), label = setNoteDone(b, on); if (!label) return; renderSectionDom(sid); commit(before, label); },
  reply: (sid, bid, edit) => { const b = S(sid) && B(sid, bid); if (!b) return; const before = JSON.stringify(model), label = edit(b); if (!label) return; renderSectionDom(sid); commit(before, label); } });
// The section as at the last Save, blocks and look, as one undo step; the other sections stay. A saved block now in another
// section stays there, so no id is on the page twice. Its phone places are the saved ones: the phone order does not run on it.
function revertSection(sid) {
  const back = changes.savedSection(sid), k = model.sections.findIndex((o) => o.id === sid);
  if (!back || k < 0) return;
  if (editing) finishTextEdit();
  const field = startRevert(sid), before = JSON.stringify(model);
  const elsewhere = new Set(model.sections.filter((o) => o.id !== sid).flatMap((o) => o.blocks.map((b) => b.id)));
  back.blocks = back.blocks.filter((b) => !elsewhere.has(b.id));
  model.sections[k] = back;
  finishRevert(sid, before, `Reverted ${sid} to the last Save`, field);
}
// Revert Block (block-revert.js): one ringed block, or a removed one, back as at the last Save in this view, one undo step
// named for the block. As with Revert Section, the phone order does not run on it.
function revertBlockAt(sid, bid) {
  const k = model.sections.findIndex((o) => o.id === sid), back = changes.savedSection(sid);
  if (k < 0 || !bid) return;
  if (B(sid, bid) && anyLocked([B(sid, bid)])) { note(sayLocked()); updateUi(); return; }
  const field = startRevert(sid, bid), next = revertBlock(model.sections, back ? [back] : [], sid, bid, bp);
  if (next === model.sections) return;
  if (editing) finishTextEdit();
  const b = next[k].blocks.find((x) => x.id === bid) || B(sid, bid), before = JSON.stringify(model);
  model.sections[k] = next[k];
  finishRevert(sid, before, `Reverted ${b ? layerLabel(b) : 'Block'}`, field);
}
const codeField = () => !blockPanel.hidden && blockPanel.querySelector('textarea[data-content="code"], textarea[data-content="embedHtml"]');
function startRevert(sid, bid = sel?.bid) {
  const field = codeField();
  if (field) codeStep(field); // finish pending typing even when the value is back where it started
  return sel?.sid === sid && blockPanel.dataset.bid === bid && field;
}
// Both commit and renderAll draw the panel. Ignore focus and start without the old folds or their history,
// even when the saved code is identical and only a setting changed.
let revertingCode = false;
function finishRevert(sid, before, label, field) {
  // commit reads the selection before renderAll can drop blocks that disappeared.
  if (sel?.sid === sid && [sel.bid, ...(sel.more || [])].some((id) => !B(sid, id))) sel = null;
  const after = JSON.stringify(model), fresh = !!field && before !== after;
  const focused = fresh && blockPanel.contains(document.activeElement);
  revertingCode = fresh;
  try {
    commit(before, label, false, after);
    renderAll();
  } finally { revertingCode = false; }
  if (!fresh) return;
  const next = codeField();
  if (focused && next) caretAtEnd(next);
  if (focused && !next) undoButton.focus(); // reverting a new block removes it
  if (next) removedNote.show('Cmd+Z and Ctrl+Z can’t undo Revert in this field. Use the page’s Undo button.');
}
// Reading order (reading-order.js): Match Layout and Alt+Arrow on a number set the section's blocks order, one undo step. Only the
// order changes, so the phone places stay as they are (base: the model after it).
const readOrder = bindReadingOrder({ sections: () => model.sections, view: () => bp, fe: (sid) => (S(sid) && sectionEl(sid) ? feEl(sid) : null), button: $('reading-toggle'),
  reorder: (sid, blocks, label) => {
    const s = S(sid);
    if (!s) return;
    if (s.locked) { sayHeld(); updateUi(); return; }
    if (editing) finishTextEdit();
    const before = JSON.stringify(model);
    s.blocks.splice(0, s.blocks.length, ...blocks);
    const after = JSON.stringify(model);
    if (after === before) return;
    renderSectionDom(sid);
    commit(before, label, false, after);
  } });
const phoneNums = bindPhoneOrder({ sections: () => model.sections, view: () => bp, fe: (sid) => (S(sid) && sectionEl(sid) ? feEl(sid) : null) });

function layer(fe, cls, a, z) {
  const el = doc.createElement('div');
  el.className = cls;
  setArea(el, a);
  if (z != null) el.style.zIndex = String(z);
  fe.append(el);
  return el;
}

// G4 (parity/findings/SNAP.json): a grid line held by the pointer moves when the leading edge
// passes the middle of the next track, so the first step takes half a pitch plus half a gap.
// A side margin counts as its width less one gap, and half a pixel: that fits a step at 51 on desktop
// and 14 on a phone (CAP-G4MARGIN.json, CAP-G4PHONE.json), why half is not known. d is the pointer's distance from `line`.
function snapColumn(m, line, d, lo, hi) {
  const n = m.colStart.length;
  const at = (l) => (l <= n ? m.colStart[l - 1] : m.colEnd[n - 1] + m.cg);
  const half = (t) => t === 1 || t === n ? (m.colEnd[t - 1] - m.colStart[t - 1] - m.cg + 1) / 2 : (m.colEnd[t - 1] - m.colStart[t - 1]) / 2;
  const p = at(line) + d;
  let l = line;
  while (l < hi && p >= at(l) + m.cg + half(l)) l++;
  while (l > lo && p <= at(l) - m.cg - half(l - 1)) l--;
  return l;
}
const rightEdgeOut = (m, line, d) => snapColumn(m, line, d, line, m.colStart.length + 1) === m.colStart.length + 1;
const leftEdgeOut = (m, line, d) => snapColumn(m, line, d, 1, line) === 1;
// The east line of a box on the left margin track, pulled d to the right: its left edge's steps, the last waiting for the right edge.
const marginEast = (m, c1, d, hi, top) => { const e = Math.min(top, c1 + snapColumn(m, 1, d, 1, 1 + hi - c1) - 1); return e === top && !rightEdgeOut(m, c1, d) ? top - 1 : e; };
// The same rule for rows, on a uniform pitch, also past the last row (traces T0013, T0014).
const snapRow = (m, line, d) => line + Math.sign(d) * Math.max(0, Math.round((Math.abs(d) - m.rg / 2) / m.pitch));

// ---------- gestures ----------
// Marquee (X13, parity/findings/X13.json): a drag of 30px from empty space in a section draws a 3px
// rgb(0, 114, 240) box. The blocks of that section it touches join the selection while held, with
// thin outlines only; on release they replace it. A box that touched nothing leaves it alone. A press
// with no drag is a click and clears it. No auto-scroll, and Escape does nothing while held.
let marquee = false; // a box up with nothing selected before it: what it touches is the selection
let boxUp = false, boxTouched = { sid: null, ids: [] };
let leftRings = null; // after a group and a box that touched nothing: rings, and nothing selected
function startMarquee(e, fe) {
  // No text selection while the box is drawn: the oracle shows none.
  e.preventDefault();
  const sid = fe.closest('section').dataset.sectionId;
  const x0 = e.clientX, y0 = e.clientY;
  const prior = sel;
  const priorIds = prior ? [prior.bid, ...(prior.more || [])] : [];
  let box = null, touched = [];
  const pick = (ids) => (ids.length ? { sid, bid: ids[0], more: ids.slice(1) } : prior);
  const move = (ev) => {
    const x1 = ev.clientX, y1 = ev.clientY;
    if (!box && Math.hypot(x1 - x0, y1 - y0) < 30) return;
    if (!box) { box = doc.createElement('div'); box.className = 'fe-marquee'; doc.body.append(box); boxUp = true; marquee = !prior; }
    const L = Math.min(x0, x1), T = Math.min(y0, y1), R = Math.max(x0, x1), Bm = Math.max(y0, y1);
    Object.assign(box.style, { left: `${L}px`, top: `${T}px`, width: `${R - L}px`, height: `${Bm - T}px` });
    touched = [...fe.querySelectorAll(':scope > .fe-block')].filter((b) => { const q = b.getBoundingClientRect(); return q.width && q.left <= R && q.right >= L && q.top <= Bm && q.bottom >= T; }).map((b) => b.dataset.blockId);
    // A selection keeps its toolbar and handles under the box, the touched blocks get rings (CAP-X13SEL2.json).
    boxTouched = { sid, ids: touched.filter((id) => !priorIds.includes(id)) };
    if (prior) drawSelection(); else select(pick(touched));
  };
  const up = (ev) => {
    doc.removeEventListener('pointermove', move);
    doc.removeEventListener('pointerup', up);
    doc.removeEventListener('pointercancel', up);
    marquee = false;
    boxUp = false;
    box?.remove();
    // A cancelled press or box is no let-go: the selection from before it comes back.
    if (ev?.type === 'pointercancel') { select(prior); return; }
    if (!box) { select(null); return; }
    // A group takes in what the box touched, one block gives way to it (CAP-X13SEL3.json, CAP-X13SEL5.json).
    if (touched.length) select(pick(prior?.more?.length && prior.sid === sid ? [...new Set([...priorIds, ...touched])] : touched));
    else if (prior?.more?.length) { select(null); leftRings = { sid: prior.sid, ids: priorIds }; drawSelection(); }
    else select(prior);
  };
  doc.addEventListener('pointermove', move);
  doc.addEventListener('pointerup', up);
  doc.addEventListener('pointercancel', up);
}

let pressedAfterEscape = false;
// A press on a block is prevented (it selects on let go), so the browser leaves the focus where it was. On a control of the
// editor's own (the Device toggle, a toolbar or panel button) the next key would be that control's: after Mobile View, a block
// pressed, ArrowDown went back to Desktop View through the toggle's arrows, and the block stayed (J07, J14; scout shots 36 and
// 38). So the press takes the focus off it, back to the page as on a fresh load, and the arrows move the block. A field keeps
// its focus and its typing. Ours, not read on the oracle.
function pressTakesKeys() {
  const f = document.activeElement;
  if (f && f !== document.body && f !== frame && !f.closest('input, textarea, select, [contenteditable="true"]')) f.blur();
}
function onDown(e) {
  if (document.body.classList.contains('is-preview')) return;
  if (e.button !== 0) return;
  const handle = e.target.closest('.fe-handle');
  const blk = e.target.closest('.fe-block');
  if (editing) {
    const same = blk && blk.dataset.blockId === editing.bid;
    // A press on the open Text outside its words (below a short text: a double-click's second press) keeps the keys in the
    // text; left to the browser it would focus the block itself, a Tab stop, and the typing after it would go nowhere.
    if (same && !editing.soft && !editing.barGone) { if (!editing.ce.contains(e.target)) e.preventDefault(); return; }
    // After one Escape a press on the block takes the keys from the text and opens nothing (CAP-ESC2.json); the same once a step
    // has pulled the frame's scroll and taken the bar (CAP-Y2BAR3.json).
    pressedAfterEscape = same;
    finishTextEdit();
  }
  const gapBand = e.target.closest('.stack-gap-handle');
  if (gapBand && sel) { e.preventDefault(); startGapDrag(e, gapBand.classList.contains('is-row')); return; }
  if (handle && sel && parentStack(sel.sid, sel.bid)) { e.preventDefault(); startKidResize(e, handle.dataset.dir); return; }
  if (handle && sel) {
    e.preventDefault();
    // Like a drag, a group too: the move past 10px changes nothing, the next one starts it (HOLD.json).
    // Starting the resize takes the handle out of the page, and a touch's later events stay on it,
    // out of reach of the page's listener. Unprevented, the browser pans and the release is lost.
    if (e.pointerType === 'touch') handle.addEventListener('touchmove', onTouchMove, { passive: false });
    gesture = { type: 'pending', resizeDir: handle.dataset.dir, group: !!sel.more?.length, sid: sel.sid, bid: sel.bid, pointerId: e.pointerId, t0: e.timeStamp, x0: e.clientX, y0: e.clientY, py0: e.clientY - feEl(sel.sid).getBoundingClientRect().top, before: JSON.stringify(model) };
    return;
  }
  if (!blk) {
    const fe = e.target.closest('section')?.querySelector('.fluid-engine');
    if (fe && isPickUnder(e) && !e.target.closest('.fe-handle, .fe-indicator') && drawAdd(e, fe)) return; // Cmd+drag: a box for a new block (draw-add.js)
    if (fe && !e.target.closest('.fe-handle, .fe-indicator')) startMarquee(e, fe);
    else select(null);
    return;
  }
  e.preventDefault();
  pressTakesKeys();
  const sid = blk.closest('section').dataset.sectionId;
  const bid = blk.dataset.blockId;
  // Shift-click adds or removes a block from the selection, as on the oracle (X8).
  if (e.shiftKey && sel && sel.sid === sid) { shiftPick(sid, bid); return; }
  // Cmd+click selects the next block underneath, by z; it only selects (pick-under.js). When the pick is the pressed block
  // itself (none under it to go to), Cmd held from the press still drags it past 10px, freed from the center snap
  // (drag-free.js); let go short of that, it is only picked.
  if (isPickUnder(e)) {
    pressedAfterEscape = false; pressFresh = false;
    const s = S(sid), to = pickUnder({ els: doc.elementsFromPoint(e.clientX, e.clientY), fe: feEl(sid), blocks: s.blocks, lay, sel, sid }) || bid;
    select({ sid, bid: to });
    if (to === bid && !anyLocked([B(sid, bid)])) {
      const r = (blockEl(bid) || blk).getBoundingClientRect();
      gesture = { type: 'pending', sid, bid, pointerId: e.pointerId, t0: e.timeStamp, wasSelected: false, pick: null, shiftFree: true, x0: e.clientX, y0: e.clientY, grabX: e.clientX - r.left, grabY: e.clientY - r.top, before: JSON.stringify(model) };
    }
    return;
  }
  const wasSelected = !pressedAfterEscape && sel && sel.sid === sid && sel.bid === bid && !sel.more?.length;
  pressedAfterEscape = false;
  const keep = sel && sel.sid === sid && [sel.bid, ...(sel.more || [])].includes(bid) && sel.more?.length;
  // A click on the selected child keeps it (S3.json children); on desktop a drag from there takes it within or out of its stack (stack-drag.js).
  const onKid = sel && sel.sid === sid && parentStack(sid, sel.bid)?.id === bid && e.target.closest(`[data-kid="${sel.bid}"]`);
  if (onKid && bp === 'desktop' && !anyLocked([B(sid, sel.bid), B(sid, bid)])) { startKidDrag(e); return; }
  pressFresh = !sel;
  // The block is selected on let go, or when a drag starts, not on the press (CAP-U9FADE4D.json, CAP-SELECTLETGO.json).
  const pick = onKid ? null : keep ? { sid, bid, more: [sel.bid, ...sel.more].filter((x) => x !== bid) } : { sid, bid };
  const r = (blockEl(bid) || blk).getBoundingClientRect(); // After one Escape the press redrew the section: blk is gone (CAP-X2UNREAD under)
  gesture = {
    type: 'pending', sid, bid: blk.dataset.blockId, pointerId: e.pointerId, t0: e.timeStamp, wasSelected, pick,
    shiftFree: !e.shiftKey, // Shift held at the press is no axis lock until it has been let go (drag-axis.js)
    onWords: wasSelected && B(sid, bid)?.type === 'text' && onWords(blk, e.clientX, e.clientY),
    // After one Escape a drag from the text opens the editor again and moves nothing; a click there opens nothing
    // (CAP-TEXTPRESS a10, CAP-TEXTPRESS3 r1 and r2; CAP-ESC2.json). The press redrew the section, so look the block up again.
    escWords: !wasSelected && sel?.sid === sid && sel.bid === bid && !sel.more?.length && B(sid, bid)?.type === 'text' && onWords(blockEl(bid) || blk, e.clientX, e.clientY),
    x0: e.clientX, y0: e.clientY, grabX: e.clientX - r.left, grabY: e.clientY - r.top,
    before: JSON.stringify(model),
  };
}

function onMove(e) {
  if (!gesture || e.pointerId !== gesture.pointerId) return;
  if (gesture.type === 'pending') {
    gesture.moves = (gesture.moves || 0) + 1;
    if (gesture.onWords) return;
    if (gesture.escWords) { if (Math.hypot(e.clientX - gesture.x0, e.clientY - gesture.y0) > 10) gesture.escDrag = true; return; }
    // The oracle starts a drag once the pointer has moved more than 10px (11 does, 10 does not).
    // The move that crosses it changes nothing, and a release right after it is no drag: the next
    // move starts the drag (parity/findings/HOLD.json).
    if (!gesture.armed) {
      gesture.armed = Math.hypot(e.clientX - gesture.x0, e.clientY - gesture.y0) > 10;
      if (gesture.armed && pressFresh) { pressFresh = false; placeChrome(); }
      return;
    }
    // A locked block, or a group holding one, is not moved or resized: the press just selects it (block-lock.js).
    if (anyLocked((gesture.resizeDir ? [sel.bid, ...(sel.more || [])] : dragIds(gesture, sel)).map((id) => B(gesture.sid, id)))) { const g = gesture; gesture = null; if (g.pick) select(g.pick); return; }
    if (gesture.resizeDir) startResize(e, gesture.resizeDir);
    else beginMove(e);
  }
  if (!e.shiftKey) gesture.shiftFree = true;
  holdFree(e); // Cmd or Ctrl held frees the block from the center snap (drag-free.js)
  gesture.lastEvent = { clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey };
  if (gesture.type === 'move') updateMove(e);
  else if (gesture.type === 'resize') updateResize(e);
  else if (gesture.type === 'gresize') updateGroupResize(e);
  // Only a move scrolls the page: a resize held near the edge leaves it where it is (CAP-RESIZESCROLL.json).
  if (gesture.type === 'move') autoScroll(gesture);
}

// A drag that starts inside the text of a selected Text, new or written and right of the words too,
// opens its editor and doesn't move it. From the empty part under the text it moves, like any block
// (CAP-TEXTPRESS.json, CAP-TEXTWIDTH7.json d1 to d6).
function onWords(blk, x, y) {
  const q = blk.querySelector('.sqs-html-content')?.getBoundingClientRect();
  return !!q && x >= q.left && x <= q.right && y >= q.top && y <= q.bottom;
}

function onUp(e) {
  if (!gesture || e.pointerId !== gesture.pointerId) return;
  if (gesture.type === 'pending') {
    // A click on a text block that was already selected opens its editor (E1, as on the oracle).
    const g = gesture;
    gesture = null;
    if (g.pick) select(g.pick);
    if (pressFresh) { pressFresh = false; placeChrome(); }
    // A Text's corner let go short of a drag is not selected, any corner: a bottom one pulled 5 or 10 px (CAP-X2EDGES.json),
    // se and ne pressed with no move (CAP-X2UNREAD.json), sw and nw pressed with no move, ne 5 and 9 px right, nw 5 up
    // (CAP-X2LEFT.json), twice each. A group's corner reaches this rule too when sel.bid is a Text (the selection's first id:
    // the first block shift-clicked, the first in DOM order for a marquee, the member pressed inside a group), and the group
    // goes; with another type there it stays. A group's handle let go is not read (no X2 or X8 read holds a group's
    // selection), so that stays as built.
    const corner = g.resizeDir || '';
    if (/^(se|sw|ne|nw)$/.test(corner) && e.pointerType !== 'touch' && B(g.sid, g.bid)?.type === 'text') { select(null); return; }
    // On a phone a handle press short of a drag lets the block go, a Text too: a Shape's south side pressed with no move, 5 up,
    // 5 and 10 down, its east side pressed and 5 left, a Text's east side pressed (CAP-X2PHONE-C/D/E.json, twice each). Refit 2 of rule P.
    if (corner && bp === 'mobile' && !g.group && e.pointerType !== 'touch') { select(null); return; }
    if ((g.wasSelected || g.escDrag) && B(g.sid, g.bid)?.type === 'text') startTextEdit(g.sid, g.bid);
    return;
  }
  const g = gesture;
  const s = S(g.sid);
  const b = B(g.sid, g.bid);
  if (g.type === 'move' && g.gap && dropNewSection(g)) return; // on the line between sections: a new one holding it (drop-new-section.js)
  if (g.type === 'move' && g.across && S(g.across.sid)?.locked) { endGesture(); renderSectionDom(g.sid); sayHeld(); return; } // no drop into a locked section (section-lock.js)
  if (g.type === 'move' && g.across && landAcross(g, s, S(g.across.sid))) { dropAcross(g); return; }
  if (g.type === 'move' && g.into) { joinStack(g); return; } // let go over a stack: it joins at the line (stack-drag.js)
  lay(b).area = g.target;
  for (const o of g.more || []) if (o.target && o.target[0] >= 1 && o.target[1] >= 1 && o.target[3] <= LAST_LINE[bp]) lay(B(g.sid, o.id)).area = o.target;
  growRows(s);
  endGesture();
  renderSectionDom(g.sid);
  // Below, g.type 'resize' is a lone block: a group's resize is 'gresize' (startResize), so no lone rule here reaches a group.
  if (g.type === 'gresize') stored = storedRows(g);
  // 98, candidate R1 under test (CAP-98SPLIT-PREDICTED.json): a lone Text made wider and left short arms the
  // stored rows too, worked out at the next layout gesture, so a block added since counts (CAP-98.json).
  else if (g.type === 'resize' && b.type === 'text' && g.target[3] - g.target[1] > g.orig[3] - g.orig[1]) stored = { sid: g.sid, bp, lone: b.id };
  if (g.fits && !/[ns]/.test(g.dir)) {
    fitTextRows(s, b, g);
    if (b.type === 'text' && g.target[3] - g.target[1] < g.orig[3] - g.orig[1]) unsettled = { sid: s.id, bid: b.id, bp };
  }
  // A mouse or pen let go well below the block's old bottom lands on the grid, not on the block's
  // overlay, and the block ends up not selected; touch keeps it, and so does text (HANDLEUP.json).
  // On a phone a resize that leaves the area as it was lets the block go: a Shape's south side 20 down, its north side 60 up
  // at the section's top, a Line's south side 20 down (CAP-X2PHONE-C.json, CAP-X2PHONE-E.json, twice each). Refit 2 of rule P.
  if (g.type === 'resize' && bp === 'mobile' && e.pointerType !== 'touch' && g.target.join() === g.orig.join()) select(null);
  // On a phone the line is the old bottom itself: 10, 20 and 30 below let go, 30 above stays (CAP-X2PHONE-A.json, CAP-X2PHONE-C.json).
  if (g.type === 'resize' && e.pointerType !== 'touch' && b.type !== 'text' && e.clientY - g.bottom0 > (bp === 'mobile' ? LET_GO_BELOW_PHONE : LET_GO_BELOW)) select(null);
  // A Text let go off a bottom corner is not selected, whichever way it was pulled: se 5 to 80 right, 60 left, up and
  // down, sw 60 left and down. Off a top corner it stays level with the old top (ne 60 right, nw 60 left) and is not
  // selected from 2 above it (ne, nw 60 up; CAP-X2TOPLINE.json 2 to 8 up). Off its east side it stays (CAP-X2STEPS.json, CAP-X2EDGES.json).
  if (g.type === 'resize' && e.pointerType !== 'touch' && b.type === 'text' && /^(se|sw)$/.test(g.dir)) select(null);
  // On a phone the north-east corner lets it go pulled down too (ne 60 down, CAP-X2PHONE-B.json), while the north-west one keeps
  // it (nw 60 down, CAP-X2PHONE-D.json), twice each; cause not known. Refit 1 of rule P.
  if (g.type === 'resize' && e.pointerType !== 'touch' && b.type === 'text' && /^(ne|nw)$/.test(g.dir) && (g.top0 - e.clientY > LET_GO_ABOVE || (bp === 'mobile' && g.dir === 'ne' && e.clientY - g.top0 > LET_GO_ABOVE))) select(null);
  if (g.type === 'move' && g.pick) select(g.pick);
  if (g.type === 'move' && g.pageScrolled) scrolledMove = { sid: g.sid, bid: g.bid };
  // After a south resize let go over the block last moved while the page scrolled under it, the page scrolls so that block's
  // bottom sits at the frame's bottom; let go elsewhere, or with no such block, none (rule H, predicted first in
  // CAP-R2PTR-PREDICTED.json: 4 of 4 fresh in CAP-R2PTR.json, where R5 without the pointer held 2; fits R5's reads, the 233 of
  // CAP-DRAGSCROLL f3, CAP-RESIZESCROLL p3, q3, CAP-RESIZESCROLL2 s1, s3 to s5, and CAP-R2X2LAST.json's se, sw and plain moves,
  // CAP-R2REMEMBER.json's let go beside it). Any south corner. The block stays remembered through a plain move of another
  // block and a resize that used it (CAP-R2X2LAST.json plain, CAP-R2TWICE.json, twice each). An east resize does not (t3).
  if (g.type === 'resize' && /s/.test(g.dir)) {
    const q = scrolledMove && blockEl(scrolledMove.bid)?.getBoundingClientRect();
    const over = q && e.clientX >= q.left && e.clientX < q.right && e.clientY >= q.top && e.clientY < q.bottom;
    if (over && q.bottom > win.innerHeight) win.scrollTo(0, Math.floor(win.scrollY + q.bottom - win.innerHeight));
  }
  // Narrowed by a corner, it takes the rows its text needs only when let go: Escape, another block or the next drag, not the
  // drop's own unselecting (CAP-SINGLEAGAIN.json f3, CAP-ONEROWHANDLE.json: 1 row at the drop, 2 and a section row more after Escape).
  if (g.type === 'resize' && b.type === 'text' && /^(se|sw|ne|nw)$/.test(g.dir) && g.target[3] - g.target[1] < g.orig[3] - g.orig[1]) unsettled = { sid: s.id, bid: b.id, bp };
  commit(g.before, `${g.type === 'move' ? 'Moved' : 'Resized'} ${g.bid} to ${g.target.join('/')}`, true);
}
// Let go over another section: the blocks are there now (drag-across.js), selected there, one undo step.
function dropAcross(g) {
  const to = g.across.sid;
  endGesture();
  renderSectionDom(g.sid);
  renderSectionDom(to);
  select({ sid: to, bid: g.bid, ...(g.more.length ? { more: g.more.map((o) => o.id) } : {}) });
  commit(g.before, `Moved ${g.bid} to another section`, true);
}
// Let go on the line between two sections: a blank section there, dressed as the one dragged from, holds the blocks at
// their own columns from row 1, selected there, one undo step. False when a block is a stack's child.
function dropNewSection(g) {
  const from = S(g.sid), ids = [g.bid, ...g.more.map((o) => o.id)], areas = newSectionAreas(ids, from);
  if (!areas) return false;
  const to = dressLike(blankSection(newId()), from);
  moveAcross(ids, areas, from, to);
  model.sections.splice(model.sections.findIndex((s) => s.id === g.gap.after) + 1, 0, to);
  endGesture();
  renderAll();
  select({ sid: to.id, bid: ids[0], ...(ids.length > 1 ? { more: ids.slice(1) } : {}) });
  commit(g.before, NEW_SECTION_LABEL, true);
  return true;
}
// Let go over a stack: the block is its child at the line's place, the stack grown by the block's span, selected, one undo step.
function joinStack(g) {
  const s = S(g.sid), b = B(g.sid, g.bid), st = B(g.sid, g.into.id), kid = b.type === 'button' ? { ...b, fit: true } : b;
  endGesture();
  s.blocks = s.blocks.filter((o) => o !== b);
  st.children.splice(g.into.at, 0, kid);
  fitStack(st, kid, 1);
  for (const name of ['desktop', 'mobile']) s.rows[name] = Math.max(s.rows[name], st.layout[name].area[2] - 1);
  renderSectionDom(g.sid);
  select({ sid: g.sid, bid: b.id });
  commit(g.before, `Moved ${b.id} into a stack`, true);
}
// Alt+Shift+PageUp (dir -1) and PageDown (1): the selection goes into the section above or below, at the same columns from
// its first free rows (drag-across.js), selected there and scrolled into view, one undo step. Ours, not read on the oracle.
function keyAcross(dir) {
  const ids = [sel.bid, ...(sel.more || [])], from = S(sel.sid);
  if (anyLocked(selBlocks())) { note(sayLocked()); return; }
  const open = model.sections.filter((s) => sectionEditable(model, s.id));
  const to = open[open.indexOf(from) + dir];
  if (!from || !to || open.indexOf(from) < 0) { note(dir < 0 ? 'No section above to move into' : 'No section below to move into'); return; }
  if (to.locked) { sayHeld(); return; }
  const before = JSON.stringify(model), areas = keyAreas(ids, from, to);
  if (!areas || !moveAcross(ids, areas, from, to)) { note('A block in a stack stays in its section'); return; }
  sel = null; // its blocks have left `from`: drawn there, the old selection reads a block that is gone (drawSelection)
  renderSectionDom(from.id);
  renderSectionDom(to.id);
  select({ sid: to.id, bid: ids[0], ...(ids.length > 1 ? { more: ids.slice(1) } : {}) });
  sectionEl(to.id)?.scrollIntoView({ block: 'start' });
  commit(before, 'Moved a block to another section', true);
}
const LET_GO_BELOW = 32; // between the two reads: 30 stays selected, 35 does not
const LET_GO_BELOW_PHONE = 0; // a drag let go 20 below does not stay, 30 above does (CAP-X2PHONE-A/C.json); 0 is inferred
// A Text's top corners: level with the old top stays selected (CAP-X2EDGES.json), 2, 4, 6, 8, 10, 20, 40, 50 and 60 above do
// not (CAP-X2TOPLINE.json, CAP-X2UNREAD.json, twice each). The line is between 0 and 2: 1 is inferred (refit 1 of the 5 that
// CAP-X2TOPLINE-PREDICTED.json scored 3 of 6).
const LET_GO_ABOVE = 1;

// Count the pixels covered up to the exclusive right edge. Use the same
// 1/64 px layout units as lineX, including for the penultimate mouse move.
const layoutPx = (x) => Math.round(x * 64) / 64;
const crossedPixels = (start, end) => Math.ceil(layoutPx(end)) - Math.ceil(layoutPx(start));

// Inferred from CAP-R2LEFTEDGE, CAP-R2SUM and CAP-R2PHONE. When the whole-pixel
// drag preview and the width at release agree, the Text keeps its rows until
// deselection. Count crossed pixels from the press, including its fractional
// position. Two drags to the same grid line can cross a different last pixel.
function keepsTextRows(g) {
  const { m, orig, x0, lastX } = g;
  const width = lineX(m, orig[3]) - lineX(m, orig[1]) - m.cg;
  const preview = Math.floor(width) + crossedPixels(x0, lastX);
  // Project the unsnapped pull from the measured tracks onto their whole-pixel
  // extent. Include the trailing gap in the pitch. At 1600 the inner tracks
  // span 1410.75 px. A 470 px pull and 470.24 px round to different widths
  // even though both land on line 18 (CAP-R2OLDROWS and CAP-R2ENDLINE-A).
  const grid = lineX(m, m.cols.length) - lineX(m, 2), whole = Math.round(grid);
  const travel = layoutPx(lastX - x0);
  const release = (width + travel + m.cg) * whole / grid - m.cg;
  // At an exact half pixel take the width leaving an even number of pixels
  // across the grid. This tie break is a fit to CAP-R2NARROW1280, not a new read.
  const pixels = Math.round(release);
  return preview === (pixels - release === 0.5 && (whole - pixels) % 2 ? pixels - 1 : pixels);
}

// Widening or narrowing a text block that fits its text keeps it fitted: its rows follow the text
// (CAP-TEXTWIDTH.json, CAP-TEXTWIDTH2.json). One made taller by hand keeps its rows (HANDLEUP.json).
function fitTextRows(s, b, g) {
  const a = lay(b).area, narrowing = g.target[3] - g.target[1] < g.orig[3] - g.orig[1];
  // Narrowing uses the preceding pointer sample (CAP-TEXTWIDTH4). On the east
  // side count to that mouse pixel, keeping the subpixel width of the drop.
  // In CAP-R2NARROW1280 narrower 19 this is one line break earlier. Use the
  // pitch at the press before overflowing content can stretch every row.
  const c = narrowing ? blockEl(b.id)?.querySelector('.sqs-block-content') : null;
  if (c) {
    let offset = Math.abs(g.stepX || 0);
    if (b.type === 'text' && g.dir === 'e' && g.stepX < 0) {
      const previous = crossedPixels(g.x0, g.lastX - g.stepX);
      const snapped = lineX(g.m, a[3]) - lineX(g.m, g.orig[3]);
      offset = previous - snapped;
    }
    c.style.width = `${c.getBoundingClientRect().width + offset}px`;
  }
  const m = narrowing && b.type === 'text' ? g.m : measure(feEl(s.id)), need = contentRows(b, m), span = a[2] - a[0];
  if (c) c.style.width = '';
  // Narrowing only adds rows. Widening takes rows off only if the need for them fell, and then by the
  // height lost: a line of text keeps two rows, and 268.9 to 224.1 goes from 7 rows to 5, though 224.1
  // needs 6 (CAP-TEXTWIDTH7.json). The next gesture takes back what it needs.
  // An Instagram post follows its width, both ways (STANDINS.json).
  const lost = b.type !== 'text' ? span - Math.max(2, need) : narrowing ? span - Math.max(g.orig[2] - g.orig[0], need) : need < g.need0 ? Math.min(span - 1, Math.ceil((g.height0 - textHeight(b)) / m.pitch)) : 0;
  if (!lost) return;
  // A Text that falls on widening moves the blocks below as a shrink by typing does, and the section gives up rows as its
  // lowest block rises (CAP-R2WIDEFALL.json: 1 row under, 4 under, pushed by the typing, lower to the right; alone, 12 go
  // to 8 in CAP-TEXTWIDTH.json). Not built: on the saved demo section the blocks below stay (CAP-TEXTWIDTH2.json).
  const fall = lost > 0 && !narrowing;
  if (fall && b.type === 'text' && holdsTextOpen(g.orig, a, lost, s.blocks.filter((o) => o !== b).map((o) => lay(o).area))) return;
  if (fall && b.type === 'text' && g.dir === 'e' && keepsTextRows(g)) {
    unsettled = { sid: s.id, bid: b.id, bp, lost, before: g.orig };
    return;
  }
  if (fall && b.type === 'text') moveWithText(s, b, a, -lost, g.orig);
  const lowest = () => Math.max(...s.blocks.map((o) => o.layout[bp].area[2])), before = lowest();
  a[2] -= lost;
  if (fall && b.type !== 'text') s.rows[bp] -= before - lowest();
  else if (!fall) { s.rows[bp] = g.rows0; growRows(s); }
  renderSectionDom(s.id);
}

// After narrowing, those rows last until the block is let go: Escape, another block or the next drag.
// Then the rows the text needs at its real width are added (CAP-TEXTWIDTH4.json, CAP-TEXTWIDTH5.json).
// Widened under rule S, the rows it would lose last the same way, and fall then (lost).
// Time alone does nothing. No undo step of its own. Growing pushes as typing does.
let unsettled = null;
let holdUndone = null; // a rule S hold that Undo took away, with the redo step that brings it back
let scrolledMove = null; // the block last moved while the page scrolled under it (R5 above)
function settleTextRows() {
  const u = unsettled;
  unsettled = null;
  const s = u && u.bp === bp ? S(u.sid) : null, b = s?.blocks.find((o) => o.id === u.bid);
  if (!b) return;
  if (u.lost) {
    const a = lay(b).area;
    moveWithText(s, b, a, -u.lost, u.before);
    a[2] -= u.lost;
    renderSectionDom(s.id);
    return;
  }
  const content = blockEl(b.id)?.querySelector('.sqs-block-content');
  if (!content) return;
  // Text that runs over stretches the rows, so the pitch is read with the text out, as a form's is.
  content.style.display = 'none';
  const free = measure(feEl(s.id));
  content.style.display = '';
  const a = lay(b).area, d = contentRows(b, free) - (a[2] - a[0]);
  if (d <= 0) return;
  moveWithText(s, b, a, d);
  a[2] += d;
  renderSectionDom(s.id);
}

// A touch drags like a mouse unless the browser pans first (TOUCHHOLD.json): it takes the pointer
// when a first move goes past its pan distance after a short press. A drag that has started, or a
// press held this long, keeps the pointer. Measured between 60 and 100 ms. The same on a handle (CAP-X11FAST.json).
const TOUCH_HOLD = 100;
function onTouchMove(e) {
  if (gesture && (gesture.type !== 'pending' || gesture.moves > 1 || e.timeStamp - gesture.t0 >= TOUCH_HOLD)) e.preventDefault();
}

function onCancel(e) {
  if (gesture && e.pointerId === gesture.pointerId) cancelGesture();
}

// After a group resize leaves a Text or Quote short of its content, the next layout gesture moves rows in
// (CAP-X8NEXT.json, CAP-X8LAG.json): d is the overflow in rows, rounded, and L the short block's bottom line.
// A block starting at or below L moves d, as does one ending on L from below the short block's top. A block
// spanning L can grow instead. A press, a select, typing and undo don't do it (CAP-X8LAG2.json).
// A short Quote (CAP-X8QUOTEBELOW.json, r1 and r2; q1, q2, m5; CAP-X8QUOTEMORE.json s1 to s4, predictions pushed first, each
// case read twice): the Quote itself grows the rows its content needs, rounded up (0.42 short: 1, 1.08: 2, 2.57: 3). The other
// blocks take the overflow rounded (0, 1, 3), except that a block across L grows at least 1. So at 0.42 a
// block that starts on L, ends on L below the top or starts below it stays, and at 1.08 a Shape across L grows 1 and one below moves 1.
// (The shortness is ours: 0.42, 1.08 and 2.57 rows for s1, s3 and s4; the oracle's Quote content reads 218.8, 252.9, 321.3 px.)
// Blocks on L (CAP-X8QUOTEON.json t1 to t3; CAP-X8QUOTEON2.json u1, u2, predictions pushed first; each case read twice): one
// ending on L from the Quote's top row grows as one across L; at 1.08 one starting on L or ending on L below the top moves d.
// Unlike a Text, a block above L that starts below the Quote's top moves too (t2, u2); one from its top row stays (u1).
// CAP-X8QUOTEREST.json to CAP-X8QUOTEREST6.json (v, w, x5; predictions pushed first, each case read in two captures): such a
// block moves by its middle line c, as if the overflow r (rows, unrounded) stretched the Quote's rows evenly: round(r * (c - top)
// / (L - top)). So a 1-row block on row 3 stays at 1.08 (v3 a Line, w1 a Shape), a Button on rows 3-5 moves 1 (w2), and at 2.57
// rows 3-5 move 1 (v4), 4-6 move 2 (w4). Blocks outside the group take the same rules (v1), and one that starts above the
// Quote's top and ends above L stays (v2, the Quote on row 3). A Quote in a group whose written Text runs over more grows only
// its own overflow, not the Text's d, even across L: 1 when short (x5), none when not (v5), and when the next gesture drags
// another block too (CAP-X8OTHERQUOTE.json, o1, o2). CAP-X8QUOTE3.json (A and B, predictions pushed first): a short Text when
// the Quote runs over most grows its own 1 and keeps its top (q1), and at 2.57 a block ending on L below the top moves 3 (q2).
// Not read: a Quote's own shortness numbers (ours).
let stored = null;
// A narrowed group's Text takes its full content height. For a block across L, fit only the stretch of the
// rows it shares with the Text, with the same give as contentRows. Rounding the whole overflow (refit 2)
// lost a row in CAP-X8NARROW u4 and CAP-X8NARROW2 v3: five of six rows stretch by 1.13 pitches in total.
// In v1 four of five stretch by 1.88, in v2 two of three by 0.72. Rounding up the whole overflow misses both.
function sharedStretch(m, top, bottom) {
  let extra = 0;
  for (let line = top; line < bottom; line++) extra += m.rows[line - 1] - m.rowMin;
  return Math.ceil(extra / m.pitch - 0.02);
}

function storedRows(g, lone = false) {
  const m = measure(feEl(g.sid)), s = S(g.sid), own = new Map();
  let d = 0, L = 0, t0 = 0, tid = null, r = 0, quote = false;
  const keep = new Set();
  for (const id of g.kept.keys()) {
    const b = B(g.sid, id), a = lay(b).area, x = contentRows(b, m, false, false, true), q = b.standin === 'quote';
    const over = q ? Math.ceil(x - 0.02) - (a[2] - a[0]) : Math.round(x - (a[2] - a[0]));
    if (over > 0) own.set(id, over);
    else if (!q && x - (a[2] - a[0]) > 0.02) keep.add(id);
    if (over > d) { d = over; L = a[2]; t0 = a[0]; tid = id; quote = q; r = x - (a[2] - a[0]); }
  }
  // A Text under half a row over is not short: nothing drifts, and the next gesture takes it from its kept rows, so its press
  // does not grow it to its content (CAP-X8LAG2.json m3 at 0.09 over, CAP-X8NARROW.json u3 at 0.27: pulled 1 row, 1 row taller).
  if (d <= 0) return keep.size && !lone ? { sid: g.sid, bp, areas: new Map(), d: 0, own, keep } : null;
  const areas = new Map(), move = quote ? Math.round(r) : d;
  const groupText = !quote && !lone;
  for (const b of s.blocks) {
    const a = [...lay(b).area];
    if (b.id === tid) a[2] += quote || lone ? d : Math.ceil(r - 0.02);
    else if (own.has(b.id) || (g.kept.has(b.id) && b.standin === 'quote')) a[2] += own.get(b.id) || 0;
    else if ((a[0] < L && a[2] > L) || (a[2] === L && a[0] <= t0)) {
      a[2] += groupText ? sharedStretch(m, Math.max(a[0], t0), L) : Math.max(1, move);
    } else if (a[2] >= L) { a[0] += move; a[2] += move; }
    else if (quote && a[0] > t0) { const k = Math.round(r * ((a[0] + a[2]) / 2 - t0) / (L - t0)); a[0] += k; a[2] += k; }
    areas.set(b.id, a);
  }
  return { sid: g.sid, bp, areas, d, own, groupText };
}
// A south pull on another block keeps the heights of blocks spanning the Text's line, including the
// one pulled (CAP-SHORTPULL shape, image). The Text still fits and lower blocks still shift. Same drop
// in CAP-X8NARROW u6 and CAP-X8NARROW2 v7: pulling the Text grows the crossing Shape, pulling the lower
// Shape leaves the crossing one alone and moves the lower one two rows before the pull.
function showStored(held = null) {
  let t = stored;
  const shift = new Map();
  stored = null;
  const lone = !!t.lone;
  if (t.lone) t = t.bp === bp && S(t.sid) && B(t.sid, t.lone) ? storedRows({ sid: t.sid, kept: new Map([[t.lone, true]]) }, true) : null;
  if (!t) return shift;
  const s = t.bp === bp ? S(t.sid) : null;
  if (!s) return shift;
  const pullOther = t.groupText && t.areas.has(held) && !t.own.has(held);
  const spare = (b) => (pullOther || b.id === held) && !t.own.has(b.id) && t.areas.get(b.id)[0] === lay(b).area[0];
  for (const b of s.blocks) if (t.areas.has(b.id) && !spare(b)) { shift.set(b.id, t.areas.get(b.id)[0] - lay(b).area[0]); lay(b).area = t.areas.get(b.id); }
  // X8 R1, refit 1 under test (CAP-98SECTION-A-PREDICTED.json, CAP-98SECTION-B-PREDICTED.json): a lone widening's stored rows give the section d rows
  // too, then it grows to its blocks as before (CAP-98.json 10 to 11 rows; CAP-98SPLIT.json 12 + 1, its blocks need 14).
  if (lone) s.rows[bp] += t.d;
  growRows(s);
  renderSectionDom(s.id);
  return shift;
}

function prepare(e, type, extra = {}) {
  if (unsettled) settleTextRows();
  // Where the pressed block stood on screen before the stored rows land: rows a short Text stretched may already show it lower.
  const top0 = stored && gesture?.type === 'pending' ? blockEl(gesture.bid)?.getBoundingClientRect().top : null;
  const keep = stored?.keep && stored.bp === bp && stored.sid === (gesture?.type === 'pending' ? gesture : sel)?.sid ? stored.keep : null;
  const shift = stored ? showStored(type === 'resize' && gesture?.type === 'pending' && /s/.test(gesture.resizeDir || '') ? gesture.bid : null) : null;
  const g = gesture?.type === 'pending' ? gesture : { sid: sel.sid, bid: sel.bid, pointerId: e.pointerId, before: JSON.stringify(model) };
  Object.assign(g, { type }, extra);
  gesture = g;
  try {
    doc.documentElement.setPointerCapture(e.pointerId);
  } catch {}
  normalize(g.sid, keep);
  g.before = JSON.stringify(model);
  const s = S(g.sid);
  const b = B(g.sid, g.bid);
  const fe = feEl(g.sid);
  g.orig = [...lay(b).area];
  g.rows0 = s.rows[bp];
  g.target = [...g.orig];
  g.m = measure(fe);
  g.secH0 = fe.closest('section')?.getBoundingClientRect().height; // the section's height before the grid follows (drop-new-section.js)
  // A block the stored rows moved is held where they put it (CAP-X8LAG.json, l3 and l6), by how far it went on screen: a Shape
  // under a Text that ran over moves by the drag only from there, 13 + 2 rows, not 14 (CAP-X8OTHERQUOTE.json, o3).
  if (shift?.get(g.bid) && g.grabY != null) g.grabY -= top0 != null ? fe.getBoundingClientRect().top + (g.orig[0] - 1) * g.m.pitch - top0 : shift.get(g.bid) * g.m.pitch;
  fe.style.gridAutoRows = `${g.m.rowMin}px`;
  showGrid(g.sid, s.rows[bp]);
  g.original = layer(fe, 'fe-original-position', g.orig);
  fe.classList.add('is-gesture');
  // parity/findings/GUIDES.json: the target ring on top of everything, and the center line of the
  // section behind the blocks. Phones show the line only while it is yellow (HOLD.json).
  g.tind = marksLayer(fe, 'fe-transform-indicator', g.orig);
  g.line = doc.createElement('div');
  g.line.className = bp === 'desktop' ? 'fe-center-line' : 'fe-center-line is-phone';
  const section = fe.closest('section');
  section.insertBefore(g.line, section.querySelector(':scope > .content-wrapper'));
  if (type === 'resize') {
    g.marks = {};
    for (const o of s.blocks) if (o.id !== g.bid) g.marks[o.id] = marksLayer(fe, 'is-other', lay(o).area, 100000 + lay(o).z);
  }
  // The flags show from the first move, also on a drag too short to change the target (T0004).
  flagNeighbours(g, g.target);
  drawSelection();
  placeChrome();
  return g;
}

function beginMove(e) {
  // A block not yet selected stays unselected while it is dragged, and is selected on the drop (CAP-SELECTLETGO.json, a 12 to 14 px, c 70 px).
  // That the block selected before is let go at the drag's start is inferred: it was not read.
  // A block already in the selection stays selected, a group too (trace T0022).
  const p = gesture.pick, fresh = p && !(sel?.sid === p.sid && [sel.bid, ...(sel.more || [])].includes(p.bid));
  if (fresh) select(null);
  else if (p) select(p);
  else if (sel?.bid !== gesture.bid && !sel?.more?.length) select({ sid: gesture.sid, bid: gesture.bid });
  if (!fresh) gesture.pick = null;
  const g = prepare(e, 'move');
  g.more = (sel?.more || []).map((id) => ({ id, orig: [...lay(B(g.sid, id)).area] }));
  // A group's ring is around all its blocks from the start.
  if (g.more.length) { const box = boxOf([g.orig, ...g.more.map((o) => o.orig)]); setArea(g.tind, box); showSizeBadge(g.tind, box, true); markSpacing(g, box); }
  const el = blockEl(g.bid);
  el.classList.add('is-dragging');
}

function updateMove(e) {
  const g = gesture;
  if (!heldGap(doc, g, e, bp, (sid) => sectionEditable(model, sid))) heldAcross(doc, g, e, bp, measure); // on the line between two sections: a new one (drop-new-section.js); over another section's grid: its outline and ring, for a let go there (drag-across.js)
  g.into = bp === 'desktop' && !g.gap && !g.across && !g.more.length && B(g.sid, g.bid).type !== 'stack' ? heldStack(doc, S(g.sid).blocks.filter((o) => o.type === 'stack' && !anyLocked([o])), g.bid, e.clientX, e.clientY, rectOf) : clearSlot(doc); // over a stack: the line where it would join (stack-drag.js)
  const fe = feEl(g.sid);
  const m = g.m;
  const top = fe.getBoundingClientRect().top;
  const [r0, c0, r1, c1] = g.orig;
  const w = c1 - c0;
  const h = r1 - r0;
  const baseLeft = m.colStart[c0 - 1];
  const baseTop = top + (r0 - 1) * m.pitch;
  // Shift pressed during the drag keeps the block on its rows or its columns, by where the pointer went most (drag-axis.js).
  const axis = dragAxis(e.clientX - g.x0, e.clientY - g.y0 + win.scrollY - (g.scroll0 ?? win.scrollY), e.shiftKey && g.shiftFree);
  const left = axis === 'cols' ? baseLeft : e.clientX - g.grabX;
  const y = axis === 'rows' ? baseTop : e.clientY - g.grabY;
  const solo = !g.more.length;
  // Held at full phone width the box is a whole pixel wide, 376 not 376.66, so its center line is gone at -24 (CAP-PHONEFULLAGAIN.json).
  const fullPhone = (a) => bp === 'mobile' && a[1] === 2 && a[3] === LAST_LINE[bp] - 1;
  const blockWidth = (fullPhone(g.orig) ? Math.floor : Number)(m.colEnd[c1 - 2] - baseLeft);
  const colPitch = m.colStart[2] - m.colStart[1];
  // The edge in front decides (G4, SNAP.json): the right one going right, the left one going left.
  // A block on the left margin track goes right by its left edge, as its width is about to change.
  // A group stops when its box reaches the side of the grid (HOLD.json).
  const origs = [g.orig, ...g.more.map((o) => o.orig)];
  const cLo = Math.min(...origs.map((a) => a[1]));
  const cHi = Math.max(...origs.map((a) => a[3]));
  const cMin = c0 + 1 - cLo;
  // A box that starts on the left margin track goes as far as the last column, not the right margin.
  // A phone does go into it, one block or a group (CAP-G4MARGIN2.json to CAP-G4MARGIN4.json, CAP-G4GROUPMARGIN.json).
  const cMax = Math.max(c0, c0 + (cLo === 1 && bp !== 'mobile' ? LAST_LINE[bp] - 1 : LAST_LINE[bp]) - cHi);
  const dx = left - baseLeft;
  // A group steps by its box's edges, not the held block's (CAP-G4LAST2.json): bl is the box's left line, bw its width, sh the held block's offset in it.
  const bl = solo ? c0 : cLo, bw = solo ? w : cHi - cLo, sh = c0 - bl;
  // A lone block on the right margin track goes left by its right edge, the mirror of the left margin, as far as the
  // first column, not the left margin, its last step waiting for its left edge to pass the left margin's middle: read on
  // 1, 2, 4, 5, 7, 8, 10, 11, 12 and 13 wide (CAP-X2STEPS.json, CAP-X2STEPS3.json, CAP-X2WIDTHS.json to CAP-X2WIDTHS3.json,
  // CAP-X2RESIZED.json, CAP-X2W5.json), inferred for the widths not read. A table, not a rule: 6 wide keeps the left edge rule, resized
  // or not, cause not known (HOLD.json, CAP-X2WIDTHS3.json G and H, CAP-X2RESIZED.json). A group and a phone are not read.
  const fromRight = dx < 0 && solo && bp !== 'mobile' && bl + bw === m.colStart.length + 1 && bw !== 6 && bw !== 9;
  let nb = (dx > 0 && bl > 1) || fromRight ? snapColumn(m, bl + bw, dx, (fromRight ? 2 : cMin - sh) + bw, cMax - sh + bw) - bw : snapColumn(m, bl, dx, cMin - sh, cMax - sh);
  if (fromRight && nb === 2 && bl > 2 && !leftEdgeOut(m, bl, dx)) nb = 3;
  // Rule T, refit 2, the last (CAP-X2T9-PREDICTED.json, predictions first). A lone 6 or 9 wide on the right margin track, whose
  // box is (width - 1) columns plus that track (M, K = M / pitch): with K under 1 it takes the left edge rule from the first pixel
  // (CAP-X2TWIDTHS.json at 1280, CAP-X2TREFIT.json at 1440). Otherwise, with n = width - 1 + round(K), a move left is on
  // 27 - (n + 2) until -(M / 2 + 5), then on 27 - (n + 1), or the left edge rule's column when that is further left, and a move
  // right goes to 27 - (width - 1 + ceil((M - 12) / pitch)). Fits the 6 wide at 1280 to 1920 (CAP-X2SIX.json, CAP-X2TWIDTHS.json,
  // CAP-X2TREFIT.json, HOLD.json, CAP-X2WIDTHS3.json G, CAP-X2W456B.json) and the 9 wide at 1600 (CAP-X2W39.json). 9 wide follows
  // the left edge rule, not the mirror.
  // Jump2 (CAP-X2JUMP2.json, 18 of 18, R1 and R2): the 6 wide makes that first jump only when its left grid line's x, to the
  // nearest half pixel, is whole; where it is .5 it keeps its own line until -(M / 2 + 5). The oracle's line 21 sits on exact halves
  // (window / 2 + 417: 1189.5 at 1545). Ours adds up fr columns in 1/64 px steps and lands a little short: 1189.4678 at 1545 on
  // the CI Mac (no scrollbar, frame as wide as the window), so a plain fraction test read .47 as "under .5" and flipped every
  // window (mid-check, macos-15, task-44cfe27f6c32b0a8). Rounded to the half pixel, 1189.4678 is 1189.5 and keeps, as read.
  if (dx !== 0 && solo && bp !== 'mobile' && (bw === 6 || bw === 9) && bl + bw === m.colStart.length + 1) {
    const M = m.cols[m.cols.length - 1], n = bw - 1 + Math.round(M / colPitch), end = bl + bw;
    const lx = Math.round(m.colStart[bl - 1] * 2) / 2, keep = bw === 6 && lx !== Math.floor(lx);
    if (M >= colPitch) nb = Math.min(nb, dx > 0 ? end - (bw - 1 + Math.ceil((M - 12) / colPitch)) : dx > -(M / 2 + 5) ? (keep ? bl : end - n - 2) : end - n - 1);
  }
  // X2 read facts, not a rule (T is frozen): a lone 3 wide on the right margin track, read only at 1600 (M 89.125; CAP-X2T9.json
  // w3 rows8, R1 and R2 agree on 18 moves). A move right goes to 23; left, from the first pixel to -48 it is on 21, from -54 to
  // -139 on 22, then the mirror about 6px sooner than the table, and line 1 (not the table's 2) once its left edge passes the
  // left margin's middle (-1347; -1341 is on 2). The cuts between reads are not read: -(M / 2 + 5) between -48 and -54, and
  // the 6px shift fits every read (6 to 13 do; the true shift is not read). Other frame widths keep the table.
  if (dx !== 0 && solo && bp !== 'mobile' && bw === 3 && bl + bw === m.colStart.length + 1 && Math.abs(m.cols[m.cols.length - 1] - 89.125) < 0.5) {
    const end = bl + bw, s = dx - 6;
    nb = dx > 0 ? end - 4 : dx > -(m.cols[m.cols.length - 1] / 2 + 5) ? end - 6 : leftEdgeOut(m, bl, dx) ? 1 : Math.min(end - 5, snapColumn(m, end, s, 2 + bw, cMax + bw) - bw);
  }
  // From the left margin track the last step waits for the right edge to pass the right margin's middle
  // (MARGINSTEPS.json, CAP-G4MARGIN3.json, CAP-G4MARGIN4.json, CAP-G4MARGIN5.json).
  if ((solo || bp === 'mobile') && bl === 1 && nb === cMax - sh && cMax > c0 && !rightEdgeOut(m, bl + bw, dx)) nb = cMax - sh - 1;
  const nc0 = nb + sh;
  // A group's ring stops when its box reaches the top (HOLD.json).
  const nr0 = Math.max(r0 + 1 - Math.min(...origs.map((a) => a[0])), snapRow(m, r0, y - baseTop));
  let t = [nr0, nc0, nr0 + h, nc0 + w];
  // Center snap (G5, parity/findings/GUIDES.json, HOLD.json): within half a column of the center
  // the line is yellow. A block of an odd width cannot center on it, so there the target takes one
  // more column and is centered, and a drop keeps it. Not for a group, nor with Cmd or Ctrl held (drag-free.js).
  const q = fe.getBoundingClientRect();
  const near = solo && !freeHeld() && Math.abs(left + blockWidth / 2 - (q.left + q.right) / 2) <= colPitch / 2;
  if (near && w % 2) {
    const cs = centerLine() - (w + 1) / 2;
    t = [nr0, cs, nr0 + h, cs + w + 1];
  }
  // Other selected blocks move by the same number of rows and columns.
  for (const o of g.more) {
    const dr = nr0 - r0, dc = nc0 - c0;
    o.target = [o.orig[0] + dr, o.orig[1] + dc, o.orig[2] + dr, o.orig[3] + dc];
  }
  // A group has one ring around all its blocks (GUIDES.json).
  const all = [t, ...g.more.map((o) => o.target)];
  const box = [Math.min(...all.map((a) => a[0])), Math.min(...all.map((a) => a[1])), Math.max(...all.map((a) => a[2])), Math.max(...all.map((a) => a[3]))];
  if (!same(t, g.target)) {
    g.target = t;
    setArea(g.tind, box);
    flagNeighbours(g, box);
    // The grid follows the target down and back up, never below its own rows (HOLD.json); held on the line below the
    // section for a new one (drop-new-section.js), it keeps its own rows, so the line stays under the pointer.
    const rows = g.gap ? g.rows0 : Math.max(g.rows0, box[2] - 1);
    if (rows !== g.shownRows) showGrid(g.sid, rows);
  } else if (g.shownRows != null) {
    const rows = g.gap ? g.rows0 : Math.max(g.rows0, box[2] - 1);
    if (rows !== g.shownRows) showGrid(g.sid, rows);
  }
  // On phones a group's line goes by where the box is, like a lone block's (HOLD.json).
  const groupLeft = m.colStart[cLo - 1];
  const groupNear = Math.abs(left - baseLeft + groupLeft + (m.colEnd[cHi - 2] - groupLeft) / 2 - (q.left + q.right) / 2) <= colPitch / 2;
  g.line.classList.toggle('is-centered', solo ? near : bp === 'desktop' ? box[1] + box[3] === 2 * centerLine() : groupNear);
  // The held block follows the pointer but stays inside the grid (HOLD.json): it stops at the top,
  // the left, 4px short of the right on desktop and on phones, and at the bottom.
  const el = blockEl(g.bid);
  const b = fe.getBoundingClientRect();
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  if (solo) {
    // A lone block takes the target's width. Wider, its left edge stays. Narrower, the place it
    // was pressed stays under the pointer.
    const width = (fullPhone(t) ? Math.floor : Number)(m.colEnd[t[3] - 2] - m.colStart[t[1] - 1]);
    el.style.width = `${width}px`;
    const shown = left + Math.max(0, blockWidth - width) * g.grabX / blockWidth;
    const yShown = clamp(y, top, b.bottom - el.getBoundingClientRect().height);
    el.style.transform = `translate(${clamp(shown, b.left, b.right - 4 - width) - baseLeft}px, ${yShown - baseTop}px)`;
    return;
  }
  // A group keeps its widths. The top, left and bottom of its box stop at the grid. On the right
  // each block stops by itself: where it would have the 4px gap if it stood at the box's left.
  const rows = origs.map((a) => a[0]), ends = origs.map((a) => a[2]);
  // On phones the block also gets a lone block's shift when its target is narrower; on desktop a
  // group from the margin track gets none (HOLD.json).
  const shift = bp === 'desktop' ? 0 : Math.max(0, blockWidth - (m.colEnd[t[3] - 2] - m.colStart[t[1] - 1])) * g.grabX / blockWidth;
  const ty = clamp(y - baseTop, -(Math.min(...rows) - 1) * m.pitch, b.bottom - top - ((Math.max(...ends) - 1) * m.pitch - m.rg));
  for (const [id, a] of [[g.bid, g.orig], ...g.more.map((o) => [o.id, o.orig])]) {
    const el2 = blockEl(id);
    const wide = m.colEnd[a[3] - 2] - m.colStart[a[1] - 1];
    if (el2) el2.style.transform = `translate(${clamp(left + shift - baseLeft, b.left - groupLeft, b.right - 4 - wide - groupLeft)}px, ${ty}px)`;
  }
}

function startResize(e, dir) {
  if (sel.more?.length) {
    const members = [sel.bid, ...sel.more];
    const g = prepare(e, 'gresize', { dir, members });
    g.more = sel.more.map((id) => ({ id, orig: [...lay(B(g.sid, id)).area] }));
    // A Text or a Quote keeps the rows its content needs at the press, however narrow the group gets (CAP-X8TYPES.json, CAP-X8TYPES2.json).
    g.kept = new Map(members.filter((id) => B(g.sid, id).type === 'text' || B(g.sid, id).standin === 'quote').map((id) => [id, contentRows(B(g.sid, id), g.m)]));
    g.box0 = boxOf([g.orig, ...g.more.map((o) => o.orig)]);
    g.box = g.box0;
    setArea(g.tind, g.box0);
    flagNeighbours(g, g.box0);
    return;
  }
  prepare(e, 'resize', { dir });
  const held = B(gesture.sid, gesture.bid), span = lay(held).area[2] - lay(held).area[0];
  gesture.fits = (held.type === 'text' || held.standin === 'instagram') && [contentRows(held, gesture.m), 2].includes(span) && span >= contentRows(held, gesture.m);
  if (gesture.fits) { gesture.need0 = contentRows(held, gesture.m); gesture.height0 = textHeight(held); }
  const q0 = blockEl(held.id).getBoundingClientRect();
  gesture.bottom0 = q0.bottom;
  gesture.top0 = q0.top;
  // A Summary Wall in flow can stretch every row in its section. Count its desktop height
  // against the unstretched grid, keeping the measured pitch for pointer geometry.
  if (bp === 'desktop' && held.label === 'Summary' && (dir.includes('s') || /^[ew]$/.test(dir))) {
    const rg = gesture.m.rg, pitch = rowFloor(feEl(gesture.sid)) + rg;
    gesture.summaryPitch = pitch;
    // BLOCKTYPES.json: the 530px Wall stretches 11 rows to the height of 14.
    // A south pull starts at that floor, then adds the pointer's rows.
    const wall = blockEl(held.id).querySelector('.summary-wall');
    if (wall && dir.includes('s')) {
      const need = Math.ceil((wall.offsetHeight + rg) / pitch - 0.02);
      if (need > span) gesture.free = { pitch, rg, need };
    }
  }
  // On a phone a stand-in's content stretches its rows. A south pull counts from the rows that content needs on the plain
  // pitch, the phone's 24px row (render.js) and its gap, and steps on that pitch: one row down gives ceil((height + gap) / pitch) + 1 (CAP-68PULL.json).
  if (bp === 'mobile' && (held.standin || held.phoneHeight)) {
    const h = blockEl(held.id).querySelector('.sqs-block-content').getBoundingClientRect().height, rg = gesture.m.rg, pitch = PHONE_ROW + rg;
    gesture.free = { pitch, rg, need: Math.max(1, Math.ceil((h + rg) / pitch - 0.13)) }; // 0.13 of a row of give (CAP-X6PHONEROWS.json)
    // Held, the block leaves the flow and its rows would close up, the page with them, and the frame's scroll would jump: the grid
    // keeps its height until the gesture ends.
    const fe = feEl(gesture.sid);
    fe.style.minHeight = `${fe.getBoundingClientRect().height}px`;
  }
}

// One axis of a block in a resized group, k being the exact size ratio. From the side of the box that stays, a block's near
// line goes to D * k and its far line to (D - 1) * k + K, K being k with a half rounded down. A half goes to the larger line
// number, so an edge on the box stays there, except at a tie when the box's start moves (CAP-X8ROWS.json to CAP-X8ROWS3.json).
function scaleSpan(a0, a1, b0, b1, n0, n1, fromEnd) {
  const k = (n1 - n0) / (b1 - b0), K = Math.ceil(k - 0.5 - 1e-9), up = (v) => Math.floor(v + 0.5 + 1e-9);
  if (fromEnd) {
    const end = up(n1 - (b1 - a1) * k), start = Math.min(end - 1, up(n1 - (b1 - a0 - 1) * k - K));
    return start < n0 ? [n0, n0 + 1] : [start, end];
  }
  const start = up(n0 + (a0 - b0) * k), end = Math.max(start + 1, up(n0 + (a1 - 1 - b0) * k + K));
  return end > n1 ? [n1 - 1, n1] : [start, end];
}

// Where a member of a resized group goes, from its area a and the box's at the start (box0) to the box now: the group's
// handles and Cmd+Arrow both place members here. A start edge that moves scales from the end (fromW, fromN).
function placeMember(sid, m, kept, box0, box, fromW, fromN, id, a) {
  const [br0, bc0, br1, bc1] = box0, [r0, c0, r1, c1] = box;
  const [cs, ce] = scaleSpan(a[1], a[3], bc0, bc1, c0, c1, fromW);
  const [rs0, re] = scaleSpan(a[0], a[2], br0, br1, r0, r1, fromN);
  const el = blockEl(id), b = B(sid, id);
  setArea(el, [rs0, cs, re, ce]);
  if (b.label === 'Summary') fitSummaryWalls(el);
  // A text block keeps the rows its content needs by moving its start up.
  const need = kept.get(id) ?? contentRows(b, m);
  const rs = re - rs0 < need ? Math.max(r0, re - need) : rs0;
  const t = [rs, cs, Math.max(re, rs + need), ce];
  setArea(el, t);
  return t;
}

// Cmd+Arrow on a group moves the box's end edge one cell, Cmd+Shift+Arrow its start edge, the box stopping at one cell and at
// the grid's sides, and each member is placed as the handles place it. Presses in a row scale from the areas at the first, as
// one pull of a handle does. Inferred, not read (KEYS.json read Cmd+Arrow on one block only).
let keyBox = null;
function keyGroupResize(key, start) {
  const sid = sel.sid, ids = [sel.bid, ...sel.more];
  normalize(sid);
  const before = JSON.stringify(model), m = measure(feEl(sid));
  const now = () => ids.map((id) => `${id}:${lay(B(sid, id)).area.join('/')}`).join();
  if (!keyBox || keyBox.sid !== sid || keyBox.bp !== bp || keyBox.start !== start || keyBox.now !== now()) {
    const orig = ids.map((id) => [...lay(B(sid, id)).area]), box0 = boxOf(orig);
    const kept = new Map(ids.filter((id) => B(sid, id).type === 'text' || B(sid, id).standin === 'quote').map((id) => [id, contentRows(B(sid, id), m)]));
    keyBox = { sid, bp, start, orig, box0, box: box0, kept };
  }
  const [dr, dc] = ARROWS[key];
  let [r0, c0, r1, c1] = keyBox.box;
  if (start) { r0 = Math.max(1, Math.min(r1 - 1, r0 + dr)); c0 = Math.max(1, Math.min(c1 - 1, c0 + dc)); }
  else { r1 = Math.max(r0 + 1, r1 + dr); c1 = Math.min(LAST_LINE[bp], Math.max(c0 + 1, c1 + dc)); }
  keyBox.box = [r0, c0, r1, c1];
  const moved = ids.map((id, k) => placeMember(sid, m, keyBox.kept, keyBox.box0, keyBox.box, start, start, id, keyBox.orig[k]));
  ids.forEach((id, k) => { lay(B(sid, id)).area = moved[k]; });
  growRows(S(sid));
  renderSectionDom(sid);
  keyBox.now = now();
  commit(before, `Keyboard resized ${ids.length} blocks to ${keyBox.box.join('/')}`);
}

function updateGroupResize(e) {
  const g = gesture;
  const fe = feEl(g.sid);
  const m = g.m;
  const top = fe.getBoundingClientRect().top;
  let [r0, c0, r1, c1] = g.box0;
  // One block's handle rule, from the press (CAP-G4GROUPRESIZE.json).
  const dx = e.clientX - g.x0, dy = e.clientY - top - g.py0;
  // A box on the left margin track grows by its left edge's steps, as one block does (CAP-G4LAST.json margin group).
  if (g.dir.includes('e')) { const hi = LAST_LINE[bp], top = bp === 'mobile' ? hi : hi - 1; c1 = c0 === 1 && dx > 0 && c1 < top ? Math.max(c0 + 1, marginEast(m, c1, dx, hi, top)) : snapColumn(m, c1, dx, c0 + 1, hi); }
  if (g.dir.includes('w')) c0 = snapColumn(m, c0, dx, 1, c1 - 1);
  if (g.dir.includes('s')) r1 = Math.max(r0 + 1, snapRow(m, r1, dy));
  if (g.dir.includes('n')) r0 = Math.min(r1 - 1, Math.max(1, snapRow(m, r0, dy)));
  const place = (id, a) => placeMember(g.sid, m, g.kept, g.box0, [r0, c0, r1, c1], g.dir.includes('w'), g.dir.includes('n'), id, a);
  const moved = [g.orig, ...g.more.map((o) => o.orig)].map((a, k) => place(k ? g.more[k - 1].id : g.bid, a));
  g.target = moved[0];
  g.more.forEach((o, k) => { o.target = moved[k + 1]; });
  g.box = [r0, c0, r1, c1];
  setArea(g.tind, g.box);
  flagNeighbours(g, g.box);
  if (r1 - 1 > g.shownRows) showGrid(g.sid, r1 - 1);
}

// Where a side pull stops, the same from each side, by type or by a stand-in's name (CAP-X6FLOORS.json, CAP-X6PHONEFLOORS.json;
// a button whatever its text, BUTTONDESIGN.json; CAP-T5PHONE.json, CAP-T11SOCIAL.json). Text, Shape and Line stop at 1.
const LEAST_COLS_PHONE = { scrolling: 3 }; // CAP-X6PHONEFLOORS.json, the only one that differs on a phone
const LEAST_COLS = { markdown: 2, social: 2, button: 3, accordion: 3, Product: 3, Donation: 3, Quote: 3, 'Page Link': 3, 'Tag Cloud': 3, RSS: 3, Tock: 3, SoundCloud: 3, Flickr: 3, OpenTable: 3, Zola: 3, Bandsintown: 3, video: 4, form: 4, scrolling: 4, Audio: 4, map: 4, code: 4, embed: 4, Instagram: 4, 'Pricing Plan': 6, Calendar: 6, Menu: 6, 'Search Field': 6, Archive: 6, Newsletter: 7, Scheduling: 8, Summary: 8, Chart: 8 };

function updateResize(e) {
  const g = gesture;
  const fe = feEl(g.sid);
  const m = g.m;
  const top = fe.getBoundingClientRect().top;
  let [r0, c0, r1, c1] = g.orig;
  const x = e.clientX;
  const y = e.clientY;
  if (x !== g.lastX) { g.stepX = x - (g.lastX ?? x); g.lastX = x; }
  const held = B(g.sid, g.bid), leastCols = (bp === 'mobile' ? LEAST_COLS_PHONE[held.type] : null) ?? LEAST_COLS[held.label] ?? LEAST_COLS[held.type] ?? 1;
  const q = fe.getBoundingClientRect();
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  // While held the block's own box follows the pointer and only the ring snaps (HOLD.json). It stops at
  // its floor and at the sides of the grid, with no 4px on the right.
  const dx = x - g.x0, dy = y - top - g.py0;
  const left0 = m.colStart[c0 - 1];
  let L = left0, R = m.colEnd[c1 - 2];
  // Its floor in pixels, so what it needs is measured at no less than the width it can end at (CAP-X6FLOORS.json: Accordion 11 rows, Quote 9).
  const leastPx = m.colEnd[leastCols] - m.colStart[1];
  if (g.dir.includes('e')) R = clamp(R + dx, L + leastPx, q.right);
  if (g.dir.includes('w')) L = clamp(L + dx, q.left, R - leastPx);
  const el = blockEl(g.bid);
  // Out of the flow, so its height does not push the grid's rows. Its area is still its place.
  Object.assign(el.style, { position: 'absolute', left: '0', top: '0', width: `${R - L}px` });
  // A held Wall can lose columns before release. Clear its old tracks before measuring content.
  if (held.label === 'Summary' && /[ew]/.test(g.dir)) fitSummaryWalls(el);
  if (g.dir.includes('e')) {
    // The step counts from the press, wherever on the handle that was (CAP-G4GRAB.json).
    const lo = Math.min(c0 + leastCols, LAST_LINE[bp]), hi = LAST_LINE[bp], d = dx;
    // A block on the left margin track grows by its left edge's steps, as a move does. It stops as a move does, and its last
    // step waits the same way (CAP-G4MARGIN.json, CAP-G4MARGIN2.json, CAP-G4MARGIN5.json, CAP-G4MARGIN6.json, BLOCKTYPES.json columnSnap).
    const top = bp === 'mobile' ? hi : hi - 1;
    if (c0 === 1 && d > 0 && c1 < top) {
      c1 = Math.max(lo, marginEast(m, c1, d, hi, top));
    } else c1 = snapColumn(m, c1, d, lo, hi);
  }
  if (g.dir.includes('w')) c0 = snapColumn(m, c0, dx, 1, Math.max(1, c1 - leastCols));
  if (g.dir.includes('s')) r1 = g.free ? r0 + g.free.need + Math.sign(dy) * Math.max(0, Math.round((Math.abs(dy) - g.free.rg / 2) / g.free.pitch)) : Math.max(r0 + 1, snapRow(m, r1, dy));
  if (g.dir.includes('n')) r0 = Math.min(r1 - 1, Math.max(1, snapRow(m, r0, dy)));
  // Guard: a target cannot be shorter than the content at the width the block has now.
  // A stand-in on a phone takes at least the rows of the height it drew at the press, on a side pull too, and keeps them as it
  // narrows; one whose content grows as it narrows, like a Quote, takes that (CAP-X6PHONEFLOORS.json).
  let need = Math.max(g.free && !g.dir.includes('n') ? g.free.need : 1, contentRows(B(g.sid, g.bid), m, false, /[ew]/.test(g.dir)));
  // A side pull gives these stand-ins the rows of the oracle's content at the new width and never gives rows back, on desktop
  // and on a phone (CAP-X6DESKROWS.json, CAP-X6PHONEROWS.json). An Instagram follows its tiles both ways: its rows at the snapped width.
  const side = /^[ew]$/.test(g.dir);
  if (side && held.standin === 'instagram') {
    // Held, it is out of the flow: measured now, the grid's rows aren't the ones its content stretched at the press. A phone's
    // grid keeps its height while held, so its rows go by the plain pitch.
    const { width, height } = el.style;
    Object.assign(el.style, { width: `${m.colEnd[c1 - 2] - m.colStart[c0 - 1]}px`, height: '' });
    need = contentRows(held, bp === 'mobile' ? { pitch: PHONE_ROW + m.rg, rg: m.rg } : measure(fe));
    Object.assign(el.style, { width, height });
    r1 = r0 + need;
  } else if (side && bp === 'desktop' && deskHeight(held.label, c1 - c0) !== undefined) {
    // A Summary takes the rows of its content's height before the pull, at the width it was pressed at, so it widens into
    // the rows of its narrower content (CAP-X6SUMMARYWALK.json: P, 9 of 11 predicted, the 2 misses pulls that moved nothing).
    // Pulled past its floor it sits there long enough to reflow: the landed width's (refit 1, CAP-X6DESKROWS.json w far in, seen;
    // CAP-X6SUMMARYFAR.json 2 of 3 fresh, frozen: from 22 columns it reached the floor late and kept the pressed width's, inferred).
    const [, o0, , o1] = g.orig;
    const past = held.label === 'Summary' && (g.dir === 'e' ? snapColumn(m, o1, dx, o0 + 1, LAST_LINE[bp]) < o0 + leastCols : snapColumn(m, o0, dx, 1, o1 - 1) > o1 - leastCols);
    const cols = held.label === 'Summary' && !past ? o1 - o0 : c1 - c0;
    need = Math.max(need, Math.ceil((deskNeed(held, cols) + m.rg) / (g.summaryPitch ?? m.pitch) - 0.02));
  }
  else if (side && bp === 'mobile' && held.phoneHeight) {
    // A pointer past the floor, where it would snap under it, takes the rows with no give: Menu 31.09 rows high is 31 at
    // its floor and 32 past it, from either side (CAP-X6FARSETTLE.json, 7 of 7 predicted).
    const [, o0, , o1] = g.orig;
    const past = g.dir === 'e' ? snapColumn(m, o1, dx, o0 + 1, LAST_LINE[bp]) < o0 + leastCols : snapColumn(m, o0, dx, 1, o1 - 1) > o1 - leastCols;
    need = Math.max(g.free?.need ?? 1, Math.ceil((phoneHeightOf(held, c1 - c0) + m.rg) / (PHONE_ROW + m.rg) - (past ? 0.02 : 0.13)));
  }
  // A Text on a corner pull takes the floor its text had one pointer step before, as a side pull does at the drop: narrowed
  // from one row it stays one row, and the text runs over until let go (CAP-TEXTWIDTH7.json f3, CAP-SINGLEAGAIN.json f3,
  // CAP-ONEROWHANDLE.json, 3 reads, se). Other corners inferred.
  if (held.type === 'text' && /^(se|sw|ne|nw)$/.test(g.dir)) { const now = need; need = g.needPrev ?? now; g.needPrev = now; }
  // A Video on a corner pull: the rows its new width takes go on the bottom, whatever the top does (CAP-X6PULLS.json, CAP-X6AGAIN.json).
  if (held.type === 'video' && g.dir.includes('n') && /[ew]/.test(g.dir) && g.orig[2] - g.orig[0] < need) r1 = g.orig[0] + need;
  if (r1 - r0 < need) {
    if (g.dir.includes('n')) {
      r0 = Math.max(1, r1 - need);
      if (r1 - r0 < need) r1 = r0 + need;
    } else {
      r1 = r0 + need;
    }
  }
  const t = [r0, c0, r1, c1];
  g.target = t;
  setArea(g.tind, t);
  flagNeighbours(g, t);
  // The grid follows the target down and back up, never below its own rows.
  const rows = Math.max(g.rows0, t[2] - 1);
  if (rows !== g.shownRows) showGrid(g.sid, rows);
  // The box's height: the content's rows at the least, and it stops at the top and bottom of the grid.
  const [or0, , or1] = g.orig;
  const top0 = (or0 - 1) * m.pitch, least = need * m.pitch - m.rg;
  let T = top0, Bt = (or1 - 1) * m.pitch - m.rg;
  // Shift and Alt change nothing on a resize: the pull is the plain one (T0008, T0009; CAP-ALT.json, CAP-IMAGEMODS.json).
  if (g.dir.includes('s')) Bt = clamp(Bt + dy, T + least, fe.getBoundingClientRect().height);
  if (g.dir.includes('n')) T = clamp(T + dy, 0, Bt - least);
  el.style.height = `${Bt - T}px`;
  el.style.transform = `translate(${L - left0}px, ${T - top0}px)`;
}

function endGesture() {
  const g = gesture;
  gesture = null;
  if (!g || g.type === 'pending') return;
  clearAcross(doc, g);
  clearGap(doc, g);
  clearSlot(doc);
  const fe = feEl(g.sid);
  fe.dataset.gridIsVisible = 'false';
  fe.style.gridAutoRows = '';
  fe.style.minHeight = '';
  clearFlags(g.sid);
  fe.classList.remove('is-gesture');
  g.line?.remove();
  for (const el of fe.querySelectorAll('.fe-grid-row, .fe-grid-num, .fe-grid-guide, .fe-original-position, .fe-marks')) el.remove();
  grid.redraw([g.sid]); // with Show Grid on, the resting grid comes back
  for (const o of g.more || []) { const el2 = blockEl(o.id); if (el2) { el2.style.transform = ''; el2.style.gridArea = ''; } }
  const el = blockEl(g.bid);
  if (el) {
    el.classList.remove('is-dragging');
    el.style.transform = '';
    el.style.gridArea = '';
    for (const k of ['width', 'height', 'position', 'left', 'top']) el.style[k] = '';
  }
  try {
    doc.documentElement.releasePointerCapture(g.pointerId);
  } catch {}
}

function cancelGesture() {
  pressFresh = false;
  const g = gesture;
  if (!g) return;
  endGesture();
  model = JSON.parse(g.before);
  note('Cancelled');
  renderAll();
}

// ---------- keyboard ----------
const ARROWS = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };

function onKey(e) {
  const mod = e.metaKey || e.ctrlKey;
  // A press on a code editor's column leaves the focus on the editor: a key does nothing there, and Meta+Z is the page's (CAP-T10UNDO.json, CAP-T10UNDO2.json).
  if (e.target.matches?.('.bp-code') && !(mod && e.key.toLowerCase() === 'z') && e.key !== 'Escape') return;
  if (editing) {
    // One Escape takes the text bar and leaves the block selected, and keys still reach the text. The next Escape,
    // or Tab then, lets the block go (CAP-ESC1.json).
    if (e.key === 'Escape' || (e.key === 'Tab' && editing.soft)) {
      e.preventDefault();
      if (editing.soft) { finishTextEdit(); select(null); } else softenTextEdit();
      return;
    }
    // Alt+F10 takes the focus to the text bar, the text keeping its selection (text-bar-keys.js).
    if (isBarKey(e) && !editing.soft && !textBar.hidden) { e.preventDefault(); textKeys.open(); return; }
    // Cmd+Z and Cmd+Shift+Z are the edit's own: one step, and the edit stays open (CAP-Y2EDIT.json). A field keeps its own.
    if (mod && !e.altKey && e.code === 'KeyZ' && !e.target.closest?.('input, textarea, select')) {
      e.preventDefault();
      const ed = editing, y0 = win.scrollY;
      ed.caretGone = false;
      if (e.shiftKey) textRedo(ed); else textUndo(ed);
      textStepScrolled(ed, y0);
      return;
    }
    if (isSplitKey(e) && !editing.soft) { e.preventDefault(); splitTextAtCaret(); return; } // Alt+Enter (text-split.js)
    if (e.key === 'Enter' && e.shiftKey && !mod && !e.altKey) {
      e.preventDefault();
      if (fmt.insertLineBreak(doc, editing.ce, win.getSelection())) { joinOrStep(editing); onTextInput(); }
      return;
    }
    // The oracle's text shortcuts: Cmd+Opt+6..3 Heading 1..4, Cmd+Opt+2..0 Paragraph 1..3,
    // Cmd+Opt+M Monospace (listed in its Text Style menu), Cmd+B and Cmd+I. e.code, because
    // Option changes e.key on macOS.
    if (mod && e.altKey && STYLE_KEYS[e.code]) { e.preventDefault(); applyFormat('style', STYLE_KEYS[e.code]); renderTextBar(); return; }
    // Cmd+Shift+8, 7 and X do what the bar's Bullet List, Numbered List and Strike do (text-list-keys.js).
    const listAct = textListKey(e);
    if (listAct) { e.preventDefault(); textMenu = null; applyFormat(listAct); renderTextBar(); return; }
    if (mod && !e.altKey && !e.shiftKey && (e.code === 'KeyB' || e.code === 'KeyI')) { e.preventDefault(); applyFormat(e.code === 'KeyB' ? 'bold' : 'italic'); if (editing) syncToggles(textBar, editing.ce, win.getSelection(), editing.strikeNext); return; }
    return;
  }
  // In a field outside the panel (the link editor for every block kind, a chart cell; any input, its checkbox too) the
  // text keys are the field's: Backspace, Delete, the arrows and a typed letter (Shift+S) leave the block alone. Other
  // shortcuts, Cmd+Z and Escape go on as before. The panel's own fields stop their keys already. Not read on the oracle.
  // Cmd+D and Cmd+Shift+H there leave the block too, and so do the arrows on the link editor's own buttons (its Clear):
  // no copy, not hidden, not moved (CAP-T12LINKKEYS.json, R1 and R2 alike, read in a Scrolling block's link field). With a
  // block picked, Cmd+D, Cmd+Shift+D and Cmd+Shift+H still cancel the browser's own shortcut (Chrome on a Mac: bookmark this
  // page, bookmark all tabs, the home page), as before (task-83d0746d126345f0, task-a78ac14b16c8d5bd).
  const inField = e.target.closest?.('input, textarea, select');
  if (inField && (e.key === 'Backspace' || e.key === 'Delete' || ARROWS[e.key] || (!mod && e.key.length === 1))) return;
  if (inField && mod && !e.altKey && (e.code === 'KeyD' || (e.shiftKey && e.code === 'KeyH'))) { if (sel && !gesture) e.preventDefault(); return; }
  if (ARROWS[e.key] && linkPop.contains(e.target)) return;
  // Cmd+F with no field focused: the canvas's Find bar (find-blocks.js). A Code or Markdown editor keeps its own.
  if (!gesture && !inField && isFindKey(e) && !e.defaultPrevented && !e.target.closest?.('[contenteditable="true"], .code-modal-box') && !document.body.classList.contains('is-preview')) { e.preventDefault(); findBar.open(); return; }
  if (!gesture && !inField && isGridKey(e) && !document.body.classList.contains('is-preview')) { e.preventDefault(); grid.toggle(); return; } // Cmd+': Show Grid (grid-toggle.js)
  if (!gesture && !inField && isHiddenKey(e) && !document.body.classList.contains('is-preview')) { e.preventDefault(); hiddenShow.toggle(); return; } // Cmd+Shift+.: Show Hidden Blocks (hidden-show.js)
  if (!gesture && !inField && isChromeKey(e) && !document.body.classList.contains('is-preview')) {
    // On a block reached by Tab and not selected (its pill names the key): its section, with nothing selected, and Escape
    // gives that block the focus back. Else with nothing selected: the section in the middle of the canvas, else the focused
    // or the hovered one (chrome-keys.js).
    const from = tabbedBlock(e);
    if (from && sel) select(null);
    const sid = from ? from.closest('section[data-section-id]')?.dataset.sectionId : sel ? sel.sid : doc && pickSection({ doc, hoverSid });
    chromeFrom = from?.dataset.blockId || null;
    if (sid && S(sid) && sectionEl(sid) && sectionEditable(model, sid)) { e.preventDefault(); chromeKeys.open(sid, !sel); return; }
  }
  if (!gesture && !inField && doc && isQuickAddKey(e) && !e.target.closest?.('[contenteditable="true"]')) { e.preventDefault(); quickAdd.add(quickAddSection({ doc, hoverSid })); return; } // Alt+Shift+N (addsec-quick.js)
  if (!gesture && !inField && isViewKey(e) && !e.target.closest?.('[contenteditable="true"]')) { e.preventDefault(); setBp(bp === 'mobile' ? 'desktop' : 'mobile', true); return; } // Alt+Shift+M (view-switch.js)
  // Alt+F10 on a block reached by Tab and not selected: it is selected, then its toolbar takes the focus, as its pill says (J14).
  if (!gesture && !inField && isBarKey(e) && tabbedBlock(e) && !document.body.classList.contains('is-preview')) {
    const t = tabbedBlock(e), sid = t.closest('section[data-section-id]').dataset.sectionId;
    e.preventDefault(); select({ sid, bid: t.dataset.blockId }); if (!toolbar.hidden) barKeys.open(); return;
  }
  if (sel && !gesture && !inField && isBarKey(e) && !toolbar.hidden && !document.body.classList.contains('is-preview')) { e.preventDefault(); barKeys.open(); return; }
  // Tab and Shift+Tab on the focused selected block: the section's next or previous block in reading order, selected and
  // focused, then the next or previous section's (block-tab.js). Past the page's ends the browser's order goes on with the
  // canvas's blocks out of it for this one press, so Shift+Tab reaches the top bar (scout 6 slice 4).
  { const from = !gesture && !document.body.classList.contains('is-preview') && tabFrom(e, sel);
    const to = from && tabStep([...model.sections, ...(model.footer || [])].filter((s) => s.id === sel.sid || sectionEditable(model, s.id) && sectionEl(s.id)?.getClientRects().length), lay, sel.sid, from, e.shiftKey);
    if (to === 'out') { const held = [...doc.querySelectorAll('.fe-block[tabindex="0"]')]; for (const el of held) el.tabIndex = -1; setTimeout(() => { for (const el of held) if (el.tabIndex === -1) el.tabIndex = 0; }); }
    else if (to) { e.preventDefault(); select(to); blockEl(to.bid)?.focus(); return; } }
  if (sel && !gesture && !inField && styleKey(e) && !e.target.closest?.('[contenteditable="true"]') && !document.body.classList.contains('is-preview') && styleTexts(styleKey(e))) { e.preventDefault(); return; } // Cmd+Alt+digit on picked Texts (group-text-style.js)
  const blockKey = !gesture && !document.body.classList.contains('is-preview') && blockKeyAction(e, sel, (bid) => B(e.target.closest('section').dataset.sectionId, bid)?.type, (sid) => sectionEditable(model, sid));
  if (blockKey) {
    e.preventDefault();
    const sid = e.target.closest('section').dataset.sectionId, bid = e.target.dataset.blockId;
    if (blockKey === 'open') startTextEdit(sid, bid);
    else if (blockKey === 'toggle') shiftPick(sid, bid);
    else select({ sid, bid });
    return;
  }
  { const all = selectAllPick(e, { sel, hoverSid, section: S, view: bp, busy: !!gesture || document.body.classList.contains('is-preview') }); if (all) { e.preventDefault(); select(all); return; } } // Cmd+A: the section's blocks (select-all.js)
  // Cmd+Shift+H hides the selection on desktop (the oracle's right-click menu shows the shortcut).
  if (sel && !gesture && mod && e.shiftKey && !e.altKey && e.code === 'KeyH') {
    e.preventDefault();
    const before = JSON.stringify(model);
    const sid = sel.sid;
    hideBlocks(sid, [sel.bid, ...(sel.more || [])], 'desktop');
    renderSectionDom(sid);
    commit(before, 'Hid on desktop with Cmd+Shift+H');
    return;
  }
  // Cmd+Alt+Shift+V: Paste Properties > Design on every block of the selection (design-clip.js).
  if (sel && designClip && isDesignPasteKey(e) && bp !== 'mobile' && !gesture && !inField && !e.target.closest?.('[contenteditable="true"]') && !document.body.classList.contains('is-preview')) { e.preventDefault(); pasteDesignOn(sel.sid, [sel.bid, ...(sel.more || [])], 'with Cmd+Alt+Shift+V'); return; }
  // Cmd+Alt+C, Cmd+Alt+V and Cmd+Alt+H: Copy and Paste Properties > Transforms and Hide on mobile, as the block menu's rows (props-keys.js).
  if (sel && !gesture && !inField && !e.target.closest?.('[contenteditable="true"]') && !document.body.classList.contains('is-preview') && runPropsKey(e, { sel, hasProps: () => bp !== 'mobile' && !NO_PROPERTIES.has(tileName(B(sel.sid, sel.bid))), hasClip: () => !!transformClip, copy: copyTransforms, paste: pasteTransforms, hide: (sid, ids) => hideBlocks(sid, ids, 'mobile'), model: () => JSON.stringify(model), render: renderSectionDom, commit, say: (t) => { note(t); sayProps(t); } })) return;
  // Alt+J joins two or more selected Texts into the first picked (text-split.js).
  if (sel?.more?.length && !gesture && !inField && isJoinKey(e) && !document.body.classList.contains('is-preview') && joinTexts()) { e.preventDefault(); return; }
  // Alt+Shift+C opens the selected block's note (block-notes.js).
  if (sel && !editing && !gesture && !inField && isNoteKey(e) && !e.target.closest?.('[contenteditable="true"]') && !document.body.classList.contains('is-preview')) { e.preventDefault(); blockNotes.open(sel.sid, sel.bid); return; }
  // Alt+] and Alt+[ step to the next or previous block note, selected and opened (notes-walk.js).
  if (!editing && !gesture && !inField && blockNotes.stepKey(e) && !e.target.closest?.('[contenteditable="true"]') && !document.body.classList.contains('is-preview')) { e.preventDefault(); blockNotes.step(blockNotes.stepKey(e)); return; }
  // Cmd+Shift+L locks the selection, or unlocks it (block-lock.js).
  if (sel && !gesture && !inField && isLockKey(e) && !document.body.classList.contains('is-preview')) { e.preventDefault(); lockBlocks(sel.sid, [sel.bid, ...(sel.more || [])]); return; }
  // Cmd+Shift+V pastes the block clip in place (paste-place.js); like Cmd+V it lets the paste event decide first.
  if (isPlaceKey(e) && !gesture && !document.body.classList.contains('is-preview') && !e.target.closest?.('input, textarea, select, [contenteditable="true"]') && readClip() && (sel?.sid || hoverSid)) { const to = sel?.sid || hoverSid, wait = pasteWait = { place: true }; setTimeout(() => { if (pasteWait === wait) { pasteWait = null; pasteFell = performance.now(); pasteClipTo(to, true); } }, 0); return; }
  // Cmd+C and Cmd+V copy and paste blocks (the oracle's right-click menu shows the shortcuts). Not in Preview: the
  // pointer may still be over a section there, and a paste would add a block to the previewed page.
  if (mod && !e.shiftKey && !e.altKey && !gesture && !document.body.classList.contains('is-preview') && (e.code === 'KeyC' || e.code === 'KeyV' || e.code === 'KeyX') && !e.target.closest?.('input, textarea, select, [contenteditable="true"]')) {
    const kd = e.target.nodeType === 9 ? e.target : e.target.ownerDocument || document;
    if (e.code === 'KeyC' && sel) { e.preventDefault(); copyBlocks(kd); return; }
    if (e.code === 'KeyX' && sel) { e.preventDefault(); copyBlocks(kd); removeSel(true); return; }
    if (e.code === 'KeyV' && !sel && S(hoverSid) && sectionClip.canvasPaste(S(hoverSid))) { e.preventDefault(); return; } // a section clip copied last (section-clip.js)
    const to = sel?.sid || hoverSid;
    // Cmd+V lets the browser's paste event come: it decides between the block clip and text copied later in another
    // app (text-paste.js). No paste event by the next turn (no clipboard access): the block clip pastes, as before.
    if (e.code === 'KeyV' && readClip() && to) {
      const wait = pasteWait = {};
      setTimeout(() => { if (pasteWait === wait) { pasteWait = null; pasteFell = performance.now(); pasteClipTo(to); } }, 0);
      return;
    }
  }
  // Shift+S stacks the selection (the oracle's right-click menu shows the shortcut).
  if (sel && !gesture && e.shiftKey && !mod && !e.altKey && e.code === 'KeyS' && !parentStack(sel.sid, sel.bid)) {
    e.preventDefault();
    if (blocksStack(e) && anyLocked(selBlocks())) { note(sayLocked()); return; } // a lock holds Stack (block-lock.js)
    const before = JSON.stringify(model);
    const sid = sel.sid;
    stackBlocks();
    renderSectionDom(sid);
    commit(before, 'Stacked with Shift+S');
    return;
  }
  if (mod && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    // Not in Preview: Undo and Redo are hidden there, and a step would change the previewed page unseen.
    if (gesture || document.body.classList.contains('is-preview')) return;
    if (e.shiftKey) redo();
    else undo();
    return;
  }
  if (e.key === 'Escape') {
    if (boxUp || leftRings && !sel) return;
    // An open menu or popover goes first; the block stays selected until the next Escape.
    if (vAlignOpen || !pinPop.hidden) { closeFloating(); return; }
    // The Button's style menu hands the focus back to the toolbar's Primary button, like the Pin popover does.
    if (!styleMenu.hidden) { closeFloating(); toolbar.querySelector('[data-tb="primary"]')?.focus({ preventScroll: true }); return; }
    if (gesture && gesture.type !== 'pending') cancelGesture();
    else {
      // A typed accordion field keeps its text: Escape commits it first (CAP-T12READS-H.json).
      const f = document.activeElement;
      if (blockPanel.contains(f) && f.matches('[data-content="accTitle"], [data-content="accDescription"]')) f.blur();
      // A panel a double-click opened closes and the block stays selected (dblclick-edit.js).
      if (dblPanel && sel && dblPanel === sel.bid && designOpen === sel.bid && !blockPanel.hidden && !sel.more?.length) { dblPanel = null; accordionEscape(); designOpen = null; updateUi(); return; }
      // The focus goes back to the block the Block Editor or its toolbar was for, not to <body> (scout 6 slice 2).
      const back = sel && !sel.more?.length ? blockEl(sel.bid) : null;
      accordionEscape(); select(null);
      if (back?.isConnected && (!document.activeElement || document.activeElement === document.body)) back.focus({ preventScroll: true });
    }
    return;
  }
  if (sel && !gesture && lockHeldKey(e) && anyLocked(selBlocks())) { e.preventDefault(); if (lockHeldKey(e) === 'remove') note(sayLocked()); return; }
  // Keys measured on the oracle (parity/findings/KEYS.json, KEYS2.json).
  if (sel && !gesture && (e.key === 'Delete' || e.key === 'Backspace')) {
    e.preventDefault(); removeSel(); return;
  }
  if (sel && !gesture && isBesideKey(e) && duplicateBeside()) { e.preventDefault(); return; } // Cmd+Shift+D (duplicate-beside.js)
  if (sel && !gesture && mod && e.key.toLowerCase() === 'd') {
    e.preventDefault();
    const before = JSON.stringify(model);
    // A group copies every member, as the group toolbar's Duplicate does.
    const ids = [sel.bid, ...(sel.more || [])];
    const sid = sel.sid;
    duplicateSel(sid, ids);
    renderSectionDom(sid);
    commit(before, ids.length > 1 ? `Duplicated ${ids.length} blocks` : 'Duplicated a block');
    return;
  }
  // With a Scrolling block's panel open and the focus on the page, not in the panel (a drag's range blurred), an arrow key
  // moves nothing: one real ArrowRight after the let go leaves the value, the rows, the block's areas and Undo and Redo as
  // they were (CAP-T12DRAGMID.json BK, BO, BL and BN, R1 to R4 alike, desktop). Not read: ArrowUp and ArrowDown (inferred),
  // the phone view (inferred), another block kind's panel, the focus on the panel itself (where Edit leaves it: kept as on the
  // page, as before the panel took the focus), an arrow with a modifier.
  if (ARROWS[e.key] && sel && !gesture && !mod && !e.altKey && !e.shiftKey && designOpen === sel.bid && !blockPanel.hidden && (e.target === blockPanel || !blockPanel.contains(e.target)) && B(sel.sid, sel.bid)?.type === 'scrolling') { e.preventDefault(); return; }
  if (sel && !gesture && !inField && acrossKey(e) && bp === 'desktop' && !document.body.classList.contains('is-preview')) { e.preventDefault(); keyAcross(acrossKey(e)); return; } // into the section above or below (drag-across.js)
  // A child picked from Layers lives in its stack: arrow keys do nothing (S3.json fromLayers.arrowKeys).
  if (ARROWS[e.key] && sel && !gesture && parentStack(sel.sid, sel.bid)) { e.preventDefault(); return; }
  // Each step below, a move or a resize of a block or a group, ends at the one flash after them (flashKeyPlace).
  if (ARROWS[e.key] && sel && !gesture && mod && sel.more?.length) { e.preventDefault(); keyGroupResize(e.key, e.shiftKey); }
  else if (ARROWS[e.key] && sel && !gesture && mod && e.shiftKey) {
    // Cmd+Shift+Arrow moves the block's start edges, as the top and left handles do: Up and Down the start row, Left and
    // Right the start column; the end edges stay. Not read on the oracle (KEYS.json read Cmd+Arrow only).
    e.preventDefault();
    normalize(sel.sid);
    const before = JSON.stringify(model);
    const b = B(sel.sid, sel.bid);
    const [dr, dc] = ARROWS[e.key];
    const a = lay(b).area;
    const next = [Math.max(1, Math.min(a[2] - 1, a[0] + dr)), Math.max(1, Math.min(a[3] - 1, a[1] + dc)), a[2], a[3]];
    // A Text never goes shorter than its content: its top may rise, and fall only while the content still fits.
    if (b.type === 'text' && dr > 0) next[0] = Math.min(next[0], Math.max(a[0], a[2] - contentRows(b, measure(feEl(sel.sid)))));
    lay(b).area = next;
    growRows(S(sel.sid));
    renderSectionDom(sel.sid);
    commit(before, `Keyboard resized ${sel.bid} to ${next.join('/')}`);
  } else if (ARROWS[e.key] && sel && !gesture && mod) {
    // Cmd+Arrow moves the block's end edges: Left and Right the end column, Up and Down the end row.
    e.preventDefault();
    normalize(sel.sid);
    const before = JSON.stringify(model);
    const b = B(sel.sid, sel.bid);
    const [dr, dc] = ARROWS[e.key];
    const a = lay(b).area;
    const next = [a[0], a[1], Math.max(a[0] + 1, a[2] + dr), Math.min(LAST_LINE[bp], Math.max(a[1] + 1, a[3] + dc))];
    if (b.type === 'text') next[2] = Math.max(next[2], a[0] + contentRows(b, measure(feEl(sel.sid))));
    lay(b).area = next;
    growRows(S(sel.sid));
    renderSectionDom(sel.sid);
    commit(before, `Keyboard resized ${sel.bid} to ${next.join('/')}`);
  } else if (ARROWS[e.key] && sel && !gesture) {
    e.preventDefault();
    if (e.shiftKey) {
      // Shift+Arrow leaves the block where it is (KEYS.json); Up and Down move it one step forward or backward, with Alt to the front or back.
      const step = zKeyStep(e), before = JSON.stringify(model), ids = [sel.bid, ...(sel.more || [])];
      if (!step) return;
      if (step === 'front' || step === 'back') zEndOrder(S(sel.sid).blocks, ids, step, (b) => lay(b).z).forEach((id) => arrange(sel.sid, id, step));
      else if (ids.length > 1) groupZSwap(sel.sid, ids, step === 'forward');
      else zSwap(sel.sid, B(sel.sid, sel.bid), step === 'forward');
      renderSectionDom(sel.sid);
      commit(before, `Moved ${sel.bid} ${step}`);
      return;
    }
    normalize(sel.sid);
    const before = JSON.stringify(model);
    const [dr, dc] = ARROWS[e.key];
    const group = [sel.bid, ...(sel.more || [])].map((id) => B(sel.sid, id));
    const nexts = group.map((b) => { const a = lay(b).area; return [a[0] + dr, a[1] + dc, a[2] + dr, a[3] + dc]; });
    if (nexts.every((n) => n[0] >= 1 && n[1] >= 1 && n[3] <= LAST_LINE[bp])) {
      group.forEach((b, k) => { lay(b).area = nexts[k]; });
      growRows(S(sel.sid));
    }
    const b = group[0];
    renderSectionDom(sel.sid);
    commit(before, `Keyboard moved ${sel.bid} to ${lay(b).area.join('/')}`);
  }
  if (ARROWS[e.key] && sel && !gesture) flashKeyPlace(!mod);
}

// The selection's ring shows its place for a moment and the live region says it (gesture-badge.js flashSizeBadge).
const keySay = keyPlaceRegion(document);
function flashKeyPlace(move) {
  const ids = [sel.bid, ...(sel.more || [])], fe = feEl(sel.sid);
  const ring = fe?.querySelector(ids.length > 1 ? ':scope > .fe-indicator.is-group' : ':scope > .fe-indicator:not(.is-member)');
  flashSizeBadge(ring, boxOf(ids.map((id) => lay(B(sel.sid, id)).area)), move, keySay);
}

// ---------- text editing ----------
function onDblClick(e) {
  const blk = e.target.closest('.fe-block');
  if (!blk && !editing) { openAddAt(e); return; }
  if (!blk || editing) return;
  const sid = blk.closest('section').dataset.sectionId, b = B(sid, blk.dataset.blockId);
  // A double-click on a Markdown block opens its panel (CAP-T10MD3.json).
  if (b && dblClickAct(b) === 'markdown') { select({ sid, bid: b.id }); designOpen = b.id; designTab = 'Content'; updateUi(); return; }
  // Any other block with no words to write in opens its Edit panel, as the toolbar's Edit does (dblclick-edit.js).
  if (b && dblClickAct(b) === 'edit') { if (!document.body.classList.contains('is-preview')) { select({ sid, bid: b.id }); openEdit(b, true); } return; }
  startTextEdit(sid, blk.dataset.blockId);
}
// A double-click on a handle fits the block: an Image to its picture's shape, a Text to its words; other kinds keep their size.
// One step, none when it already fits (handle-fit.js).
function fitByHandle(sid, bid, dir) {
  if (editing) finishTextEdit();
  const b = B(sid, bid);
  if (!b || gesture) return;
  select({ sid, bid });
  if (b.type !== 'image' && b.type !== 'text') return;
  if (b.locked) { note(sayLocked()); return; }
  normalize(sid);
  const before = JSON.stringify(model), m = measure(feEl(sid)), img = blockEl(bid)?.querySelector('.fluid-image-container img');
  const next = fitArea(b.type, dir, lay(b).area, m, { nat: img && [img.naturalWidth, img.naturalHeight], need: b.type === 'text' ? contentRows(b, m) : 0, last: LAST_LINE[bp] });
  if (same(next, lay(b).area)) return;
  lay(b).area = next;
  growRows(S(sid));
  renderSectionDom(sid);
  commit(before, b.type === 'image' ? 'Fitted to picture' : 'Fitted to words');
}

const textHeight = (b) => blockEl(b.id)?.querySelector('.sqs-block-content')?.offsetHeight ?? 0;
// x of grid line k (1 is the left edge of the first column), on the browser's 1/64 px layout steps: the computed track
// widths are rounded to 4 places, which adds up to 805.4994 for line 14 at 1600, where the box is at 805.5.
const lineX = (m, k) => layoutPx(k - 1 < m.colStart.length ? m.colStart[k - 1] : m.colEnd[m.colEnd.length - 1]);
const selectionLeft = new Map(); // block id: the html it was left with and where its selection was
const previewed = new Map(); // the text of each block when Preview last forgot its selection

function startTextEdit(sid, bid) {
  if (editing?.soft && editing.bid === bid) { editing.soft = false; blockEl(bid).classList.add('is-text-editing'); editing.ce.focus(); renderTextBar(); placeToolbar(); return; }
  const b = B(sid, bid);
  if (!b || b.type !== 'text' || editing) return;
  // A rule S hold falls when its edit opens, as when it is let go, and the typing grows it from there (CAP-R2HELDTYPED-A/B.json:
  // held 1/2/7/15, double-clicked 1/2/5/15, 4 paragraphs typed 1/2/8/15, let go the same). Not read: a narrowing's hold.
  if (unsettled?.lost && unsettled.sid === sid && unsettled.bid === b.id) settleTextRows();
  select({ sid, bid: b.id });
  const before = JSON.stringify(model);
  const el = blockEl(b.id);
  el.classList.add('is-text-editing');
  const ce = el.querySelector('.sqs-html-content');
  ce.contentEditable = 'true';
  ce.focus();
  // The caret starts inside the last text, so a press finds its block even when it's empty (CAP-E4ENTER.json).
  // Opened again, the selection is where it was left (CAP-E4REOPEN.json), unless the text changed since.
  // Preview forgets a dismissed block's selection (CAP-E4REOPEN2.json), but keeps the one still picked.
  const range = doc.createRange();
  const fromStart = previewed.get(b.id) === b.html; // A change since, an Undo say, puts it back at the end (CAP-E4REOPEN2.json)
  range.selectNodeContents([...ce.querySelectorAll('h1, h2, h3, h4, p, pre')].at(fromStart ? 0 : -1) ?? ce);
  range.collapse(fromStart);
  const s = win.getSelection();
  s.removeAllRanges();
  s.addRange(range);
  const kept = textRange(ce, selectionLeft.get(b.id));
  if (kept) s.setBaseAndExtent(...kept);
  const fe = feEl(sid);
  const m = measure(fe);
  fe.style.gridAutoRows = `${m.rowMin}px`;
  editing = { sid, bid: b.id, before, ce, m, area: [...lay(b).area], need: contentRows(b, m), height0: textHeight(b), prevHeight: textHeight(b), marks: [before], atMark: true, prevHtml: ce.innerHTML, prevArea: [...lay(b).area], lastInput: 0 };
  ce.addEventListener('beforeinput', onTextBeforeInput);
  ce.addEventListener('input', onTextInput);
  ce.addEventListener('paste', onPaste);
  ce.addEventListener('keydown', notePlainPaste);
  ce.addEventListener('focus', () => { if (editing) editing.keysOff = false; });
  doc.addEventListener('selectionchange', onTextSelection);
  renderPanel();
  renderTextBar();
  // select() above showed the block toolbar; writing hides it, so no edge of it shows by the text bar (an oracle shot with
  // the editor open: nothing but its own shadow above or below the bar).
  placeToolbar();
}

// Paste (E5): our own cleanup with the oracle's rules (app/src/paste.js).
function onPaste(e) {
  const ed = editing;
  if (!ed) return;
  e.preventDefault();
  const dt = e.clipboardData;
  // One web address over selected words links them, one step of the text's undo (paste.js linkPaste).
  const sel = win.getSelection(), href = linkPaste(dt.getData('text/plain'), sel);
  if (href) {
    const range = sel.getRangeAt(0);
    textStep(ed, ed.ce.innerHTML, ed.area);
    if (fmt.setLink(doc, ed.ce, sel, range, href)) {
      onTextInput();
      textStep(ed, ed.ce.innerHTML, ed.area);
      renderTextBar();
      return;
    }
  }
  // Cmd+Shift+V takes the plain half only: a paragraph per line, none of the copied formatting (paste.js plainPaste).
  const was = ed.ce.innerHTML;
  insertPaste(doc, ed.ce, win.getSelection(), cleanPaste(doc, plainPaste() ? '' : dt.getData('text/html'), dt.getData('text/plain')), dt.getData('text/plain'));
  // A step of its own, as in the other fields: the text before it ends one, and what comes next starts one (ours, a paste was not read).
  if (ed.ce.innerHTML !== was) { if (!ed.atMark) textStep(ed, ed.prevHtml, ed.prevArea); ed.stepNext = true; }
  onTextInput();
}

// Edit > Design (parity/findings/DESIGN.json): Background and Blur switches, Opacity,
// Rotate, Scale X and Y, Offset X and Y, Skew X and Y. The values go into the block's
// transform-vars rule (render.js designCss), with Stroke and Blend Mode.
let designOpen = null;
let designTab = 'Design';
const tabOfType = new Map(); // a block type's last panel tab (CAP-T15EDITTAB.json)
let blendOpen = false;
// A mode pointed at in the open Blend Mode list shows on the block until a pick, Escape, a close or the pointer leaves (blend-preview.js; ours).
const blendPrev = blendPreview({ getEl: (bid) => doc?.querySelector(`.fe-block[data-block-id="${bid}"]`) });
// A press or an arrow onto custom Thickness from S, M or L stores nothing and adds no undo step: the panel shows the custom range
// at that size's width, the size it left still checked (CAP-T12THICKPICK.json), until a Cmd+Z or Cmd+Shift+Z (custom checked, at
// the width it gives back) or a range change (custom stored, checked). S, M or L, No Stroke or the panel opened again ends it: a
// size is checked again, on the phone too (CAP-T12THICKUNDO.json, N1 to N3). { id, bp, from }, not in the model.
let thickCustom = null; const thickOn = (b) => thickCustom?.id === b.id && thickCustom.bp === bp;
let bstyleOpen = false;
let fihOpen = false;
// The Animation tab (T15): which view, for which row of b.animations. i is null while a new row
// has no preset yet: nothing is added until a tile or Start blank is pressed.
const ANIM_LIST = { view: 'list', i: null, trigger: 'hover', tab: null, menu: false };
let anim = { ...ANIM_LIST };
let animClip = null; // copied rows
let animPosed = null; // the block held in the pose of the End, Start or Range tab
let animPlaying = false;
let animPlay = null; // after the next draw: 'tiles'
let embedData = false;
// A stand-in's view (Audio's Podcast, Summary's Size and Spacing), for the block it was opened on.
let spView = null;
let accView = null; // 'acc-item:<n>' or 'acc-dividers'
let scrView = null; // a Scrolling item's view: { bid, n }
// Text Size's more is the panel's, not the block's: the block it was pressed on while its panel stays open. Opened again, the
// panel shows the choice whose size the block has, more only for a size that is none (CAP-T12RANGEUNDO.json T and U).
let scrMore = null;
let accGrew = false; // an edit in the item view on show made the block grow
let imageView = null; // the image Shape picker's tab, or null
let fxView = null; // the Image Effect panel: 'list', 'settings' or null
let fxOpen = []; // its settings groups that are open: they all start closed
const blockPanel = $('block-panel');
holdPanelPaging(blockPanel);
const dialogEl = $('block-dialog');
dialogEl.addEventListener('scroll', () => { dialogEl.style.setProperty('--dl-scroll', `${dialogEl.scrollTop}px`); dialogEl.style.setProperty('--dl-scroll-x', `${dialogEl.scrollLeft}px`); }); bindChartGridPaste(dialogEl, () => (sel ? chartOf(B(sel.sid, sel.bid)).data : null), (data) => setDialogValue('chartData', data)); // spreadsheet cells pasted into a Chart cell
// A control the focus reaches half under the title and tabs or past the box's foot scrolls into view (scout 16, ours): Tab
// left a Chart cell half under the foot of a 720 by 450 window's box. The scroll-padding keeps it clear of the band.
dialogEl.addEventListener('focusin', (e) => {
  const t = e.target, r = t.getBoundingClientRect(), b = dialogEl.getBoundingClientRect(), pad = parseFloat(getComputedStyle(dialogEl).scrollPaddingTop) || 0;
  if (t.matches('.dl-tab') || t === dialogEl) return;
  if (r.top < b.top + pad || r.bottom > b.top + dialogEl.clientHeight || r.left < b.left || r.right > b.left + dialogEl.clientWidth) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
});
bindChartGridRemove(dialogEl, () => (sel ? chartOf(B(sel.sid, sel.bid)).data.map((row) => [...row]) : null), (data) => setDialogValue('chartData', data)); // a Chart row's or series' Remove
bindChartGridSort(dialogEl, () => (sel ? chartOf(B(sel.sid, sel.bid)).data : null), (data) => setDialogValue('chartData', data)); // a Chart header's Sort
bindChartTranspose(dialogEl, () => (sel ? chartOf(B(sel.sid, sel.bid)).data : null), (data) => setDialogValue('chartData', data)); // Chart Data's Swap Rows and Series
bindChartGridKeys(dialogEl, () => (sel ? chartOf(B(sel.sid, sel.bid)).data : null), (data) => setDialogValue('chartData', data)); // arrows and Enter go cell to cell
bindChartGridMove(dialogEl, () => (sel ? chartOf(B(sel.sid, sel.bid)).data : null), (data) => setDialogValue('chartData', data)); // a Chart row or series moved by its grip or Alt+Arrow
bindChartGridStats(dialogEl, () => !!sel && chartOf(B(sel.sid, sel.bid)).type === 'Pie Chart'); // Chart Data's totals line under the grid
bindChartCellNumbers(dialogEl, () => (sel ? [sel.bid, chartOf(B(sel.sid, sel.bid))] : null), (u) => setDialogValue(u.prefix ? 'chartPrefix' : 'chartSuffix', u.prefix ?? u.suffix)); // a cell that is no number marked; a typed sign offered as the unit
const chartPaletteList = bindChartPaletteList(dialogEl, () => (sel ? { el: blockEl(sel.bid), palette: chartOf(B(sel.sid, sel.bid)).palette } : null), (name) => setDialogValue('chartPalette', name)); // Color Palette's list previews on the canvas
const chartSeriesColors = bindChartSeriesColors(dialogEl, () => (sel ? chartOf(B(sel.sid, sel.bid)) : null), (colors) => setDialogValue('chartColors', colors), () => textSwatches().map(([l, , rgb]) => [l, toHex(colorParts(rgb).rgb).toUpperCase()])); // a series' own colour from its swatch
bindChartCsvFile(dialogEl, () => (sel ? chartOf(B(sel.sid, sel.bid)) : null)); // Chart's Open .csv file and Download .csv
let dlgTab = null; // the open tab of T12's dialog
let shapeUi = null; // the open popup of a shape's Design tab: { kind, bid, custom }
let codeCommit = false;
// A step taken while a range in the panel is still held leaves the panel as it is (scrolling-panel.js DRAG_PAUSE).
let panelHeld = false;
// A picture or video lands, or goes, from a button in the Block Editor (Add a Video, Replace, Remove): the redraw would drop the
// focus on the body, and the next Tab would start at the top bar. The same act takes it back, or the first of its kind that is
// left (Remove → Add a Video); a focus that went somewhere else on purpose is left alone (scout 7 slice 2; ours).
const PRESSED = ['data-video-act', 'data-image-act'];
const pressedAct = (panel) => {
  const a = document.activeElement;
  if (!panel.contains(a)) return null;
  const attr = PRESSED.find((n) => a.hasAttribute(n));
  return attr ? [attr, a.getAttribute(attr)] : null;
};
function pressedBack(panel, pressed) {
  if (!pressed || (document.activeElement && document.activeElement !== document.body)) return;
  const [attr, act] = pressed, open = (el) => el && !el.disabled && el.getClientRects().length;
  const to = [...panel.querySelectorAll(`[${attr}="${act}"]`)].find(open) || [...panel.querySelectorAll(`[${attr}]`)].find(open);
  to?.focus({ preventScroll: true });
}
function renderBlockPanel() {
  if (panelHeld) return;
  settleVideoColors();
  if (shapeUi && !shapeUi.section && (!sel || shapeUi.bid !== sel.bid || designOpen !== sel.bid)) closeShapePop();
  if (shapeUi?.kind === 'anchor') queueMicrotask(() => { if (shapeUi?.kind === 'anchor') renderShapePop(); }); // an undo too
  const b = sel && designOpen === sel.bid && !sel.more?.length ? B(sel.sid, sel.bid) : null;
  if (b && dialogOf(b)) { blockPanel.hidden = true; renderDialog(b); return; }
  if (!dialogEl.hidden) { const had = dialogEl.contains(document.activeElement); dialogEl.hidden = true; dialogEl.dataset.key = ''; if (had) refocusSelected(true); } // the focus was in it: back to the block, not the body (scout 17)
  if (!sel || sel.bid !== linkPop.dataset.bid) closeLinkPopover();
  if (!b && accView) for (const li of doc.querySelectorAll('.accordion-item[data-is-open]')) if (li.previousElementSibling || li.parentElement.dataset.isExpandedFirstItem !== 'true') li.removeAttribute('data-is-open');
  if (!b) { anim = { ...ANIM_LIST }; syncAnimView(null); blendOpen = false; blendPrev.end(); bstyleOpen = false; fihOpen = false; embedData = false; spView = null; accView = null; scrView = null; scrMore = null; imageView = null; ffView = null; showFormPost(null); fxView = null; panelMoved = null; if (!blockPanel.hidden) { blockPanel.hidden = true; } if (designOpen && (!sel || designOpen !== sel.bid)) designOpen = null; return; }
  if (b.type !== 'image' || b.mode !== 'shape' || designTab !== 'Design') imageView = null; // undo can leave Shape
  if (b.type !== 'image' || b.empty || designTab !== 'Design') fxView = null;
  if (fxView === 'settings' && !b.effect) fxView = 'list'; // undo can take the effect away
  if (b.type !== 'accordion' || (accView?.startsWith('acc-item:') && !b.items[Number(accView.slice(9))])) accView = null; // undo can take the item away
  if (scrView && (scrView.bid !== b.id || b.type !== 'scrolling' || scrView.n >= (b.items || [0]).length)) scrView = null; // undo can take the item away
  if (scrMore !== b.id) scrMore = null;
  const content = b.type === 'button' ? { label: b.label, href: b.href, pages: siteLinkGroups() } : b.type === 'image' ? { src: b.src, href: b.href, pages: siteLinkGroups(), alt: b.alt, filename: b.filename, title: b.title, caption: b.caption, description: b.description, empty: !!b.empty, focal: b.focal, aspect: b.aspect, lightbox: !!b.lightbox, hotspots: b.hotspots, compare: !!b.compare, compareSrc: b.compareSrc, compareAlt: b.compareAlt, beforeLabel: b.beforeLabel, afterLabel: b.afterLabel, compareDir: b.compareDir, layout: b.imageLayout, posterTitle: b.posterTitle, posterSubtitle: b.posterSubtitle, posterButton: b.posterButton, posterHref: b.posterHref }
    : b.type === 'video' && !b.html ? { kind: 'video', description: b.description, video: b.video, lost: clipLost(b.video?.src) }
    : b.type === 'markdown' ? { kind: 'markdown', text: b.text || '' }
    : b.type === 'code' && b.html != null ? { kind: 'code', html: b.html, mode: b.codeMode || 'html', showSource: !!b.showSource }
    : b.type === 'accordion' ? { kind: 'accordion', items: b.items, faq: b.faq, expandFirst: b.expandFirst, multiple: b.multiple, dividers: b.dividers, showFirst: b.showFirst, showLast: b.showLast, iconSize: b.iconSize, iconThickness: b.iconThickness, iconLeft: b.iconLeft, rowPadding: b.rowPadding, icon: b.icon, titleStyle: b.titleStyle, titleAlign: b.titleAlign, descStyle: b.descStyle, descWidth: b.descWidth, descPad: b.descPad, descAlign: b.descAlign, descPlace: b.descPlace, dividerSize: b.dividerSize, dividerOpacity: b.dividerOpacity }
    : b.type === 'line' ? { kind: 'line', lineDir: b.lineDir, lineAlign: b.lineAlign, lineStyle: b.lineStyle, lineEnds: b.lineEnds, lineStart: b.lineStart, lineEnd: b.lineEnd }
    : b.type === 'social' ? (() => { const l = socialLook(b, bp === 'mobile'); return { kind: 'social', links: socialList(), err: socErr, socialMode: b.socialMode, shareOff: b.shareOff, iconBorder: l.iconBorder, iconStyle: l.iconStyle, iconThick: l.iconThick, iconSize: l.iconSize, align: l.align, showNames: l.showNames, socialLayout: l.socialLayout }; })()
    : b.type === 'map' ? { kind: 'map', ...mapOf(b), mapName: b.mapName, mapAddress: b.mapAddress, mapCity: b.mapCity, mapCountry: b.mapCountry }
    : b.type === 'form' ? { kind: 'form', sendTo: b.sendTo, sendAddress: b.sendAddress, sendEmail: b.sendEmail, fieldShape: formValues(model.siteStyles).shape, formName: b.formName || `${pageTitle()} Form`, button: b.button || 'Send', ...formView(b, bp), highlight: b.highlight || 'none', fihOpen, lightboxBg: shapeColorOf(b, 'lightboxBg'), fields: b.fields || [], post: postOf(b), pages: siteLinkGroups() }
    : b.type === 'embed' ? { kind: 'embed', html: b.html, as: b.embedAs || 'link', url: b.embedUrl, invalid: b.embedInvalid, description: b.description, video: b.embedAs !== 'code' && embedPlayer(b.embedUrl)?.kind === 'video', thumb: !!b.embedThumb, thumbSrc: b.embedThumbSrc }
    : b.standin === 'quote' ? { kind: 'quote', ...quoteOf(b), appear: b.appear, quoteStyle: b.quoteStyle, quoteShare: !!b.quoteShare }
    : b.standin === 'newsletter' ? { kind: 'newsletter', ...newsletterOf(b), post: postOf(b), pages: siteLinkGroups() }
    : b.type === 'scrolling' ? { kind: 'scrolling', ...scrollOf(b, bp), sizeMore: scrMore === b.id, href: b.href, linkHeld: scrollLinkHeld(b), pages: siteLinkGroups(), item: scrView?.bid === b.id && designTab === 'Content' ? scrView.n : null }
    : standinPanelOf(b) ? { kind: 'standin', name: b.label, values: b.sp || {} } : null;
  if (spView && (spView.bid !== b.id || content?.kind !== 'standin')) spView = null;
  if ((!content || content.kind === 'line') && designTab === 'Content') designTab = 'Design';
  if (b.type === 'markdown') designTab = 'Content'; // it has no other tab (CAP-T10MD3.json)
  if (!panelTabs(content).includes(designTab)) designTab = panelTabs(content)[0]; // a tab this panel lacks (Formatting Help or Design on a stand-in without it) opens its first, never one it can't draw (scout 15)
  if (content?.kind === 'newsletter' ? designTab === 'Animation' : designTab === 'Storage' && content?.kind !== 'form') designTab = content ? 'Content' : 'Design'; // a Newsletter and a Form have Storage (form-send-to.js); a Newsletter has no Animation
  if (b.type !== 'social') { socView = null; socErr = ''; } else if (socView?.startsWith('soc-row:') && !socialList()[Number(socView.slice(8))]) socView = null; // undo can take the row away
  if ((b.type !== 'form' && b.standin !== 'newsletter') || blockPanel.dataset.bid !== b.id) ffView = null; else if (ffOpen() && !(ffField(b) && (!ffView.startsWith('ff-opt:') || followOf(ffField(b), ffView.split(':')[2]).length))) ffView = 'ff-list'; // undo can take the field away
  showFormPost(b);
  const mdField = b.type === 'markdown' && blockPanel.querySelector('textarea[data-content="markdown"]');
  if (codeCommit) return; // the field's own text changed nothing else here, and a redraw would take a press on Mode from under it
  if (mdField && mdField === document.activeElement && fullOf(mdField) !== (b.text || '')) { mdField.value = b.text || ''; dropFolds(mdField, mdField.value); mdLines(mdField); paintMdBar(mdField); } // Revert Block, pressed with the field in focus; Undo lets go of the field first (leaveField)
  if (!revertingCode && blockPanel.contains(document.activeElement) && document.activeElement.matches('[data-content],[data-hot],[data-compare],[data-afield],[data-ff-field],[data-ff-opt],[data-ff-post],[data-form-lbtext],.bp-rt')) return; // keep a field being typed in
  const shape = b.type === 'shape' && b.standin !== 'quote' && b.standin !== 'newsletter' && !standinPanelOf(b) ? { radius: cornerFor(b, bp).first, stretch: b.stretch !== false, shape: b.shape, corners: shownCorners(b), color: shapeFill(b, bp) || themeInk(b, 'fill'), paint: gradOn(b) ? gradientCss(b.gradient) : null, strokeInk: themeInk(b, 'stroke') } : null;
  const image = b.type === 'image' ? { layout: b.imageLayout, mode: b.mode || 'fill', shapeId: b.imageShape || 'circle', src: b.empty ? '' : b.src || '', focal: b.focal, aspect: b.aspect, corner: cornerFor(b, bp).first, corners: shownCorners(b), empty: !!b.empty, stretch: !!b.stretch, overlay: !!b.overlay, overlayColor: shapeColorOf(b, 'overlay'), blendName: BLEND_MODES.find((m) => blendValue(m) === (b.overlayBlend || 'normal')), lightbox: !!b.lightbox, lens: !!b.lens, lensStrength: Number(b.lensStrength) || 2, lensSize: b.lensSize || 'M', themeName: b.lightboxTheme === 'light' ? 'Light Overlay' : 'Dark Overlay', fxView, fxOpen, effect: b.effect } : null;
  const stack = b.type === 'stack' ? { ...stackAxes(b, bp), gap: b.gap ?? 20, gapOpen: stackGapOpen, pad: b.padding, four: !!b.padFour } : null;
  const kidBox = parentStack(sel.sid, sel.bid) ? blockEl(sel.bid)?.getBoundingClientRect() : null;
  const kid = kidBox ? { ...kidSize(b, bp), open: kidSizeOpen, noHug: b.type === 'shape' && b.stretch !== false, fixed: { w: `${Math.round(kidBox.width)}px`, h: `${Math.round(kidBox.height)}px` } } : null;
  const buttonView = b.type !== 'button' ? null : bp === 'mobile' && b.btnMobile ? b.btnMobile : { fit: b.fit, align: b.halign };
  const button = buttonView ? { style: b.buttonStyle || 'primary', fit: !!buttonView.fit, align: buttonView.align || 'center', icon: b.btnIcon, iconAt: b.btnIconAt } : null;
  const lookWas = !revertingCode && blockPanel.dataset.bid === b.id && !blockPanel.hidden ? blockPanel.querySelector('.bp-code.is-look textarea') : null;
  const lookKeep = lookWas && { value: fullOf(lookWas), folds: foldsOf(lookWas), start: lookWas.selectionStart, end: lookWas.selectionEnd, dir: lookWas.selectionDirection, top: lookWas.scrollTop };
  const dShown = { ...designFor(b, bp), scaleLinked: scaleLinked(b, 'design'), textCols: b.type === 'text' && bp !== 'mobile' }; if (blockPanel.hidden || !dShown.stroke || !thickOn(b)) thickCustom = null;
  if (!blendOpen) blendPrev.end();
  const pressed = pressedAct(blockPanel); // Add a Video, Replace, Remove: the button keeps the focus through the redraw (scout 7 slice 2)
  blockPanel.innerHTML = blockPanelHtml(thickCustom ? { ...dShown, strokeSize: 'custom', strokePx: dShown.strokeSize === 'custom' ? dShown.strokePx : STROKE_PX[dShown.strokeSize || (b.type === 'shape' ? 'M' : 'S')], strokeFrom: thickCustom.from } : dShown, designTab, content, (b.type === 'form' || b.standin === 'newsletter') && designTab === 'Content' && ffView ? ffView : b.type === 'social' && designTab === 'Content' && socView ? socView : b.type === 'accordion' && accView ? accView : spView ? `sp-view:${spView.label}` : imageView ? `image-shape:${imageView}` : fxView ? 'image-fx' : designTab === 'Content' && embedData ? 'embed-data' : designTab === 'Animation' ? animListHtml(animRowsOf(b), bp === 'mobile', bp === 'mobile' ? { order: animPhoneOrder(b.animations || []), own: (b.animations || []).map((a) => !!a.phone) } : {}) : (blendOpen ? 'blend' : bstyleOpen ? 'bstyle' : null), shape, image, stack, button, kid);
  // The phone's Transforms head has no More actions (CAP-COVERAGE.json, difference 77).
  if (bp === 'mobile') for (const m of blockPanel.querySelectorAll('.bp-more')) m.remove();
  if (blockPanel.dataset.bid !== b.id || (anim.i != null && !b.animations?.[anim.i]) || (anim.view === 'editor' && anim.i == null)) anim = { ...ANIM_LIST }; // another block, or undo took the row away
  if (designTab === 'Animation' && anim.view !== 'list') blockPanel.innerHTML = anim.view === 'picker' ? animPickerHtml(anim.trigger, animRowsOf(b)[anim.i], anim.menu) : animEditorHtml(animRowsOf(b)[anim.i], anim.tab, anim.naming, scaleLinked(b, 'pose'), b.type === 'text');
  if (fxView) paintEffectTiles(blockPanel, b.src); liveEffectTiles(blockPanel, fxView && b.src); // the tiles' stills, and one playing live while pointed at
  if (b.type === 'markdown') paintMdBar(blockPanel.querySelector('textarea[data-content="markdown"]'));
  blockPanel.style.width = (b.type === 'code' || b.type === 'markdown') && designTab === 'Content' ? `${CODE_PANEL_WIDTH}px` : '';
  syncAnimView(b);
  // An item's view holds that item open on the canvas (ACCORDION.json).
  if (b.type === 'accordion') showAccordionItem(b);
  placeBlockPanel();
  const opening = blockPanel.hidden; // shut until now: Edit opens it again, on any block, at the top
  blockPanel.hidden = false;
  placeBlendList();
  pressedBack(blockPanel, pressed);
  const lookNow = blockPanel.querySelector('.bp-code.is-look textarea');
  if (lookNow && lookKeep?.value === lookNow.value) { adoptFolds(lookNow, lookKeep.folds); lookNow.setSelectionRange(lookKeep.start, lookKeep.end, lookKeep.dir); lookNow.scrollTop = lookKeep.top; } // the band stays when focus leaves (CAP-T10LOOK.json)
  paintCode(lookNow); // measures, so it must be showing
  if (blockPanel.dataset.bid !== b.id || opening) { blockPanel.dataset.bid = b.id; blockPanel.scrollTop = 0; } // another block, or the panel opened again, starts at the top
  if (shapeUi) renderShapePop(); // undo can change what an open popup shows
  drawPhoneControls(b);
}
// T12's older dialogs (dialogs.js, CAP-DIALOGS.json): no way out inside them. A press on the section beside one closes
// it and lets the block go; Escape and a press on its own block leave it open. It sits by the block's right edge, at a
// height read against the window: 235 to 241 whatever the block's top, so ours holds it to the frame (inferred).
const dialogPages = () => pageRoutes().sort((a, b) => a.title.localeCompare(b.title));
// Edit gives the first control that takes input the focus, with its ring (CAP-T12PALETTES.json: Chart Type on Chart, read
// once; CAP-T12DIALOGFOCUS4.json: SoundCloud's live field, Bandsintown and Flickr, rows out under 0005 that still take it, read twice). A row that redraws the dialog keeps the focus on its own control.
const DIALOG_FIRST = '.dl-row select:not([disabled]), .dl-row input[type="text"]:not([disabled]), .dl-row textarea:not([disabled])';
// With none (Page Link, Instagram, Calendar, Tag Cloud, RSS), the shown tab, else the first page row, else the first control
// that takes the focus, else the dialog itself: the toolbar's Edit hides as the dialog opens, and its focus fell to the body (scout 17).
const dialogFirst = () => dialogEl.querySelector(DIALOG_FIRST) || dialogEl.querySelector('.dl-tab[aria-selected="true"]') || dialogEl.querySelector('[data-dl-page]')
  || [...dialogEl.querySelectorAll('button:not([disabled]), [tabindex="0"]')].find((el) => el.getClientRects().length) || Object.assign(dialogEl, { tabIndex: -1 });
function renderDialog(b) {
  const d = dialogOf(b), key = JSON.stringify([b, dlgTab]), opening = dialogEl.hidden;
  if (dialogEl.dataset.key !== key) {
    const top = dialogEl.scrollTop, side = dialogEl.scrollLeft, left = dialogEl.querySelector('.dl-grid')?.scrollLeft ?? 0, had = dialogEl.contains(document.activeElement) ? document.activeElement.dataset.dl : null;
    dialogEl.innerHTML = dialogHtml(b, dlgTab, b.label === 'Page Link' ? dialogPages() : []);
    if (dialogEl.dataset.bid === b.id) { dialogEl.scrollTop = top; dialogEl.scrollLeft = side; const g = dialogEl.querySelector('.dl-grid'); if (g) g.scrollLeft = left; }
    dialogEl.dataset.key = key;
    dialogEl.dataset.bid = b.id;
    if (had) dialogEl.querySelector(`[data-dl="${had}"]`)?.focus({ preventScroll: true });
  }
  dialogEl.hidden = false; // shown before it is placed: a narrow box's rows are measured to fit them (fitDialogRows)
  placeDialog(b);
  if (opening) dialogFirst().focus({ preventScroll: true });
}
// The box is held inside the part of the stage the window shows (scout 16, ours, not read): 16 px in at the sides and under
// the canvas's top (the Mobile View note sits over the stage above it), 8 at the foot, so Chart at 1440 by 900 keeps its read place (235 to 892). Past that it moves in, then shrinks, and
// scrolls inside itself; narrower than its rows (Chart, SoundCloud, Bandsintown, Instagram and Flickr at 390) it also
// scrolls sideways, the title and tabs held in place. Before, at 390 only 27 to 31 px of it showed at the right edge, and
// at 720 by 450 (1440 at 200 %) Chart ran to 1113 by 966.
function placeDialog(b) {
  const d = dialogOf(b), el = blockEl(b.id);
  if (!d || !el) return;
  const f = frame.getBoundingClientRect(), st = stage.getBoundingClientRect();
  const lo = Math.max(st.left, 0) + 16, hi = Math.min(st.right, innerWidth) - 16, up = Math.max(st.top, f.top, 0) + 16, foot = Math.min(st.bottom, innerHeight) - 8;
  const w = Math.max(0, Math.min(d.w, hi - lo)), h = Math.max(0, Math.min(d.h, foot - up));
  const x = Math.max(lo, Math.min(f.left + el.getBoundingClientRect().right + d.dx, hi - w)), y = Math.max(up, Math.min(f.top + d.top, foot - h));
  dialogEl.style.width = `${w}px`;
  dialogEl.style.height = `${h}px`;
  dialogEl.style.left = `${x - st.left}px`;
  dialogEl.style.top = `${y - st.top}px`;
  dialogEl.classList.toggle('is-narrow', w < d.w);
  dialogEl.style.setProperty('--dl-fit', `${Math.max(0, w - 66)}px`);
  fitDialogRows(dialogEl);
}
// A row's change is one undo step. A gallery row that changes the content's height refits the rows to it, as Flickr
// read four times (CAP-ROWSFLICKR.json) and Instagram 13 times (CAP-T12INSTAASPECT-*.json).
// A change that shrinks an Instagram's content drops the rows it lost, rounded up, and one more, never under the fit:
// max(fit, rows - 1 - ceil(drop / pitch)), new or not, after keys or a pull (CAP-T12INSTAFLOOR-2.json: 5 of 5 unseen, frozen).
// One that grows the content fits it.
// Chart's rows only grow: a title over its 8 rows kept them, and a Flip that took 44 off kept 11 (CAP-T12CHARTLOOK.json).
function setDialogValue(k, v, more = {}) { // more: other keys written in the same undo step
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model);
  const content = () => blockEl(b.id)?.querySelector('.sqs-block-content')?.getBoundingClientRect().height;
  const was = content();
  for (const [key, val] of Object.entries({ ...more, [k]: v })) if (JSON.stringify(val) === JSON.stringify(DIALOG_DEFAULTS[key])) delete b[key]; else b[key] = val;
  renderSectionDom(sel.sid);
  const now = content();
  if (b.standin && now !== was) {
    const a = lay(b).area, m = formPitch(b), fit = contentRows(b, m); // the pitch with the content out, as it stretches the rows
    const need = b.standin === 'instagram' && now < was ? Math.max(fit, a[2] - a[0] - 1 - Math.ceil((was - now) / m.pitch)) : fit;
    setFormRows(b, S(sel.sid), b.standin === 'chart' ? Math.max(need, a[2] - a[0]) : need);
  }
  commit(before, `${dialogOf(b).title} changed`);
}
// Content Link's pages: a press, Enter or Space makes the row's page the block's (page-link.js), one undo step; the focus stays on the row.
function pickLinkPage(name) {
  if (B(sel.sid, sel.bid).linkPage !== name) setDialogValue('linkPage', name);
  dialogEl.querySelector(`[data-dl-page="${CSS.escape(name)}"]`)?.focus({ preventScroll: true });
}
dialogEl.addEventListener('keydown', (e) => {
  const pg = (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('[data-dl-page]');
  if (!pg || !sel) return;
  e.preventDefault(); e.stopPropagation();
  pickLinkPage(pg.dataset.dlPage);
});
dialogEl.addEventListener('click', (e) => {
  // A press outside the Are You Sure? box, on the dialog, lands on a layer over it and does what Cancel does: the box goes, the
  // text stays and Update takes the focus (CAP-T12CHARTASK.json: the Data tab read covered, a press at its spot closed the box
  // and left the tab and the text as they were).
  if (e.target.closest('.dl-veil')) { dialogEl.querySelector('.dl-confirm')?.remove(); e.target.remove(); dialogEl.querySelector('[data-dl-action="csv"]')?.focus({ preventScroll: true }); return; }
  const tab = e.target.closest('[data-dl-tab]');
  if (tab) { dlgTab = tab.dataset.dlTab; dialogEl.scrollTop = 0; renderDialog(B(sel.sid, sel.bid)); return; }
  const box = e.target.closest('button[data-dl]');
  if (box && !box.disabled) setDialogValue(box.dataset.dl, box.getAttribute('aria-checked') !== 'true');
  const pg = e.target.closest('[data-dl-page]');
  if (pg && sel) { pickLinkPage(pg.dataset.dlPage); return; }
  // The + under the rows adds a row of 0s, the + after the series a series of 0s, and the focus goes to its name (CAP-T12CHARTCELLS2.json,
  // CAP-T12CHARTCELLS3.json). One undo step each.
  const add = e.target.closest('[data-dl-add]');
  if (add && sel) {
    const data = chartOf(B(sel.sid, sel.bid)).data.map((row) => [...row]), n = data[0].length - 1;
    if (add.dataset.dlAdd === 'row') data.push(['', ...Array(n).fill('0')]); else data.forEach((row, r) => row.push(r ? '0' : ''));
    setDialogValue('chartData', data);
    dialogEl.querySelector(`[data-dl-cell="${add.dataset.dlAdd === 'row' ? `${data.length - 1},0` : `0,${n + 1}`}"]`)?.focus({ preventScroll: true });
    // The row + scrolls the panel to its end: 42 in the one read (CAP-T12CHARTCELLS2.json, rows 555 to 513). Inferred: to the end.
    if (add.dataset.dlAdd === 'row') dialogEl.scrollTop = dialogEl.scrollHeight;
    else { const g = dialogEl.querySelector('.dl-grid'); if (g) g.scrollLeft = g.scrollWidth; }
    return;
  }
  // Update asks first: Are You Sure?, centred on the button, Confirm focused; Cancel keeps the box's text, Confirm makes it the
  // data (CAP-T12CHARTCELLS2.json, CAP-T12CHARTCONFIRM.json).
  const upd = e.target.closest('[data-dl-action="csv"]');
  if (upd && !upd.disabled) {
    dialogEl.querySelectorAll('.dl-confirm, .dl-veil').forEach((x) => x.remove());
    const row = upd.closest('.dl-row'), box = document.createElement('div'), veil = document.createElement('div');
    veil.className = 'dl-veil'; veil.style.height = `${dialogEl.scrollHeight}px`;
    box.className = 'dl-confirm'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'dl-confirm-title'); box.setAttribute('aria-describedby', 'dl-confirm-text');
    box.innerHTML = '<div class="dl-confirm-title" id="dl-confirm-title">Are You Sure?</div><div class="dl-confirm-text" id="dl-confirm-text">This will overwrite the current chart data.</div><button type="button" data-dl-confirm="cancel">Cancel</button><button type="button" data-dl-confirm="ok">Confirm</button>';
    dialogEl.append(veil, box);
    // Placed by its drawn size: 350 by 138 as read; narrower than the dialog in a 390 or 320 window, taller when its words wrap.
    box.style.top = `${row.offsetTop + (row.offsetHeight - box.offsetHeight) / 2}px`; box.style.left = `${(dialogEl.clientWidth - box.offsetWidth) / 2}px`;
    box.querySelector('[data-dl-confirm="ok"]').focus({ preventScroll: true });
    return;
  }
  const answer = e.target.closest('[data-dl-confirm]');
  if (answer) {
    answer.closest('.dl-confirm').remove(); dialogEl.querySelector('.dl-veil')?.remove();
    // The focus goes back, never to the page: Cancel to Update, Confirm to the Chart Data box (inferred, not read on the oracle).
    if (answer.dataset.dlConfirm === 'ok') { const t = dialogEl.querySelector('[data-dl-area]'); setDialogValue(t.dataset.dlArea, parseCsv(chartCsvInput(t))); dialogEl.querySelector('[data-dl-area]')?.focus({ preventScroll: true }); }
    else dialogEl.querySelector('[data-dl-action="csv"]')?.focus({ preventScroll: true });
  }
});
dialogEl.addEventListener('input', (e) => {
  const area = e.target.closest('[data-dl-area]');
  if (area && sel) { const u = dialogEl.querySelector('[data-dl-action="csv"]'); if (u) u.disabled = chartCsvInput(area) === chartCsv(chartOf(B(sel.sid, sel.bid)).data); return; }
  if (e.target.matches?.('[data-dl="scUrl"]')) { e.target.removeAttribute('aria-invalid'); dialogSay(e.target, ''); } // typing clears the refusal and its words
  const r = e.target.closest('input[type="range"][data-dl]');
  if (r) r.parentElement.querySelector('.dl-count').textContent = r.dataset.suffix ? `${r.getAttribute('aria-label')} ${r.value}${r.dataset.suffix}` : `${r.value} ${r.getAttribute('aria-label')}`;
});
// Tab from a Chart cell goes to the next cell, its text selected, skipping the + (CAP-T12CHARTCELLS2.json, CAP-T12CHARTCELLS3.json).
// The change redraws the grid, so the next cell is found again by its place after it.
// The Are You Sure? box is modal: Tab and Shift+Tab go round Cancel and Confirm only, as the Exit question does.
dialogEl.addEventListener('keydown', (e) => {
  const ask = e.key === 'Tab' && dialogEl.querySelector('.dl-confirm');
  if (ask) {
    e.preventDefault();
    const all = [...ask.querySelectorAll('[data-dl-confirm]')], at = all.indexOf(document.activeElement);
    all[at < 0 ? (e.shiftKey ? all.length - 1 : 0) : (at + (e.shiftKey ? all.length - 1 : 1)) % all.length].focus({ preventScroll: true });
    return;
  }
  const cell = e.key === 'Tab' && sel && e.target.closest?.('[data-dl-cell]');
  if (!cell) return;
  const all = [...dialogEl.querySelectorAll('[data-dl-cell]:not(:disabled)')], next = all[all.indexOf(cell) + (e.shiftKey ? -1 : 1)];
  if (!next) return;
  e.preventDefault();
  const key = next.dataset.dlCell;
  cell.blur();
  const to = dialogEl.querySelector(`[data-dl-cell="${key}"]`);
  to?.focus({ preventScroll: true }); to?.select?.();
});
dialogEl.addEventListener('change', (e) => {
  const cell = e.target.closest('[data-dl-cell]');
  if (cell && sel) {
    const [r, k] = cell.dataset.dlCell.split(',').map(Number), c = chartOf(B(sel.sid, sel.bid)), data = c.data.map((row) => [...row]);
    data[r][k] = cell.value;
    data[r][k] = cleanCell(data, r, k); // '$1,200' is stored as 1200 in the same undo step (chart-cell-numbers.js)
    setDialogValue('chartData', data, { chartColors: colorsAfterEdit(c, r, k, data[r][k]) }); // a renamed series keeps its colour
    return;
  }
  const c = e.target.closest('[data-dl]');
  if (!c || !sel) return;
  // SoundCloud's box takes a soundcloud.com address or nothing; another is refused, shown invalid, and the block keeps its own.
  if (c.dataset.dl === 'scUrl') { const v = c.value.trim(); c.toggleAttribute('aria-invalid', !!v && !soundcloudPlayer(v)); dialogSay(c, c.hasAttribute('aria-invalid') ? SC_TAKES : ''); if (c.hasAttribute('aria-invalid')) return; c.value = v; }
  setDialogValue(c.dataset.dl, c.type === 'range' ? Number(c.value) : c.value);
  if (c.type === 'range') c.blur();
});
// A refused dialog field's words (SoundCloud's address; ours, scout 16): a role=alert line right under the field's row, tied
// by aria-describedby, as sayUnder does in the panels. The dialog's rows are placed by top, so the rows under the field move
// down by the line's height while it shows, and back when it goes (typing in the field takes it away, a redraw drops both).
const SC_TAKES = 'SoundCloud takes a soundcloud.com address, such as https://soundcloud.com/artist/track; the block keeps the one it has.';
const dlRows = () => [...dialogEl.querySelectorAll(':scope > .dl-row')];
function dialogSay(box, text) {
  const row = box.closest('.dl-row'), old = dialogEl.querySelector(':scope > .dl-say');
  if (old) {
    const at = parseFloat(old.style.top), h = old.offsetHeight;
    old.remove(); box.removeAttribute('aria-describedby');
    for (const r of dlRows()) if (parseFloat(r.style.top) > at) r.style.top = `${parseFloat(r.style.top) - h}px`;
  }
  if (!text || !row) return;
  const at = parseFloat(row.style.top) + row.offsetHeight, id = `fe-typed-say-${box.dataset.dl}`;
  row.insertAdjacentHTML('afterend', `<p class="dl-say bp-au-err" id="${id}" role="alert" style="top:${at}px;left:${row.style.left};width:${row.style.width}">${escapeHtml(text)}</p>`);
  const h = dialogEl.querySelector(`#${id}`).offsetHeight;
  for (const r of dlRows()) if (parseFloat(r.style.top) >= at) r.style.top = `${parseFloat(r.style.top) + h}px`;
  box.setAttribute('aria-describedby', id);
}
const dialogOpen = () => !dialogEl.hidden && sel && designOpen === sel.bid;
function holdDialogEscape(e) {
  if (dialogOpen()) dialogEl.querySelector('.dl-confirm')?.classList.add('is-key'); // a key shows Confirm's ring (CAP-T12CHARTASK.json escape)
  if (e.key === 'Escape' && dialogOpen()) { chartPaletteList.close(); chartSeriesColors.close(); e.preventDefault(); e.stopImmediatePropagation(); } // an open Color Palette list or series colour popup closes, the dialog stays
}
window.addEventListener('keydown', holdDialogEscape, true);
function dialogPress(e) {
  if (!dialogOpen()) return;
  const on = e.target.closest?.('.fe-block')?.dataset.blockId;
  if (on === sel.bid) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  designOpen = null;
  // On another block the dialog closes and the open block goes, and the pressed one is not taken (CAP-T12DIALOGOTHER2.json,
  // CAP-T12DIALOGOTHER3.json: no block toolbar after, the section's controls on hover). On the section the press goes on and lets it go.
  if (on) { e.preventDefault(); e.stopImmediatePropagation(); select(null); return; }
  renderBlockPanel();
}
// A phone's dotted labels and its button right of the Animation tab, on any block with that tab.
const phoneMenu = $('phone-menu');
phoneMenu.innerHTML = PHONE_MENU_HTML;
const phoneBtn = () => blockPanel.querySelector('[data-phone-btn]');
const phoneItems = () => [...phoneMenu.querySelectorAll('[role=menuitem]')];
// Closed, the button says so; a key that closed it gives the focus back to the button.
const closePhoneMenu = (refocus) => {
  phoneMenu.hidden = true;
  document.querySelectorAll('[data-phone-btn]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
  if (refocus) phoneBtn()?.focus();
};
function drawPhoneControls(b) {
  const tabs = blockPanel.querySelector('.sp-tabs');
  if (bp !== 'mobile') { closePhoneMenu(); return; }
  markPhoneLabels(blockPanel, b);
  if (designTab === 'Animation') { markAnimLabels(blockPanel, b.animations?.[anim.i]?.phone); closePhoneMenu(); return; }
  if (tabs?.querySelector('[data-btab="Animation"]')) { tabs.insertAdjacentHTML('beforeend', phoneButtonHtml(hasOverrides(b))); phoneBtn().setAttribute('aria-expanded', String(!phoneMenu.hidden)); }
  else closePhoneMenu();
}
blockPanel.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-phone-btn]');
  if (!btn) return;
  if (!phoneMenu.hidden) closePhoneMenu(); else openPhoneMenu(phoneMenu, btn);
});
document.addEventListener('pointerdown', (e) => { if (!phoneMenu.hidden && !e.target.closest('#phone-menu, [data-phone-btn]')) closePhoneMenu(); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !phoneMenu.hidden) { e.preventDefault(); e.stopPropagation(); closePhoneMenu(true); } }, true);
// Arrows, Home and End move through the rows; Enter or Space presses one; Tab leaves the menu closed.
phoneMenu.addEventListener('keydown', (e) => {
  const items = phoneItems(), at = items.indexOf(document.activeElement);
  const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
  if (to != null) { e.preventDefault(); items[(to + items.length) % items.length].focus(); }
  else if ((e.key === 'Enter' || e.key === ' ') && at >= 0) { e.preventDefault(); items[at].click(); }
  else if (e.key === 'Tab') closePhoneMenu();
});
phoneMenu.addEventListener('click', (e) => {
  const act = e.target.closest('[data-phone-act]')?.dataset.phoneAct;
  if (!act || !sel) return;
  closePhoneMenu();
  if (act === 'go') { setBp('desktop'); return; }
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model), top = blockPanel.scrollTop;
  // The form coming back is a rise the next step answers, as Lightbox off (FORMFIELDS.json, lightbox.offThenPress).
  if (act === 'reset' && b.type === 'form' && formView(b, 'mobile').lightbox && !formView(b, 'desktop').lightbox) b.formH = { ...b.formH, [bp]: formHeight(b) };
  (act === 'reset' ? resetOverrides : pushOverrides)(b);
  renderSectionDom(sel.sid);
  commit(before, act === 'reset' ? 'Reset all overrides' : 'Push to desktop');
  renderBlockPanel();
  blockPanel.scrollTop = top;
});
function syncAnimView(b) {
  const el = b ? blockEl(b.id) : null, a = b && designTab === 'Animation' && anim.view === 'editor' && !document.body.classList.contains('is-preview') ? animRowsOf(b)[anim.i] : null, key = a && poseKey(anim.tab);
  if (animPosed && (animPosed !== el || !key)) { releasePose(animPosed); animPosed = null; }
  if (key && el && !animPlaying) { holdPose(el, a[key], a); animPosed = el; }
  const play = animPlay;
  animPlay = null;
  if (play === 'tiles' && b) blockPanel.querySelectorAll('.an-tile[data-anim-tile]').forEach((t) => { const a = tileRow(t.dataset.animTile); if (a) playTile(t.querySelector('.an-sq'), a); });
}
// The row a picker tile makes: one of the trigger's six, or one saved (anim-presets.js).
function tileRow(id) {
  if (PRESETS[anim.trigger].some((x) => x.id === id)) return newAnimation(anim.trigger, id);
  const s = savedPresets.find(anim.trigger, id);
  return s ? fromSaved(anim.trigger, s) : null;
}
function animRowsOf(b) { return (b.animations || []).map((a) => rowOn(a, bp)); }
function animRows() { return animRowsOf(B(sel.sid, sel.bid)); }
function animEdit(label, change) {
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model);
  b.animations = [...(b.animations || [])];
  change(b.animations);
  if (!b.animations.length) delete b.animations;
  renderSectionDom(sel.sid);
  commit(before, label);
  renderBlockPanel();
}
// Apply to section (ours): the row on every other block of the section, a Stagger apart in reading order (staggerRows). A block
// with a row of the same trigger has it replaced, others get it added; on a phone the copies are phone rows, as edits there are.
// One undo step for all of it.
function animToSection(i, step) {
  const src = animRows()[i];
  if (!src) return;
  const before = JSON.stringify(model), done = staggerRows(S(sel.sid).blocks.filter((b) => b.id !== sel.bid), src, step);
  for (const { block, row } of done) {
    const l = block.animations = [...(block.animations || [])], j = l.findIndex((a) => rowOn(a, bp).trigger === row.trigger);
    animPlace(l, j < 0 ? l.length : j, row);
  }
  renderSectionDom(sel.sid);
  commit(before, 'Apply animation to section');
  renderBlockPanel();
  if (done.length) removedNote.show(`${done.length} block${done.length === 1 ? '' : 's'} animated`);
}
// Preview plays on the block itself. The tab's pose comes back when it ends.
function animPreview(a) {
  const el = blockEl(sel.bid);
  if (!el || !a) return;
  animPlaying = true;
  playPreview(el, anim.view === 'editor' ? slowedRow(a) : a, () => { animPlaying = false; if (sel && designOpen === sel.bid) syncAnimView(B(sel.sid, sel.bid)); }, anim.view === 'editor' && anim.tab === 'End');
}
function openAnimOptions(mode, target, extra = {}) {
  shapeUi = { kind: 'animopts', bid: sel.bid, custom: null, mode, rect: target.getBoundingClientRect(), opener: mode === 'sel' ? target : null, ...extra };
  renderShapePop();
  shapePop.hidden = false;
}
// A press on anything else in the tab ends a preview that is playing.
function animStopPreview() {
  if (!animPlaying) return;
  animPlaying = false;
  const el = sel && blockEl(sel.bid);
  if (el) releasePose(el);
}
// A preset's editor opened by its tile's Edit plays the row once on the stage: its slow-starting run first shows 777 and 817 ms
// after the press's click (CAP-T15FLOATHOLD1.json and 2, the press held: the click starts it, not the pointerdown), so it starts
// 470 ms after the click; not if the editor has changed by then.
let stageOpenTimer = 0;
function stageOnOpen() {
  clearTimeout(stageOpenTimer);
  const sq = blockPanel.querySelector('.an-stage .an-sq'), at = anim.i;
  stageOpenTimer = setTimeout(() => { const a = animRows()[at]; if (a && sq?.isConnected && anim.view === 'editor' && anim.i === at) playStage(sq, slowedRow(a)); }, 470);
}
function animAction(el) {
  if (el.dataset.anim !== 'play') animStopPreview();
  const act = el.dataset.anim, i = el.dataset.i == null ? null : Number(el.dataset.i), rows = animRows();
  if (act !== 'saveas') anim.naming = null;
  if (act === 'saveas') { anim.naming = savedPresets.nextName(rows[anim.i].trigger); renderBlockPanel(); const n = blockPanel.querySelector('[data-anim-name]'); n?.focus(); n?.select(); return; }
  if (act === 'savename') { const a = rows[anim.i], n = blockPanel.querySelector('[data-anim-name]')?.value.trim(); if (a) savedPresets.add(a.trigger, n || savedPresets.nextName(a.trigger), a); }
  else if (act === 'cancelname') anim.naming = null;
  else if (act === 'unsave') { savedPresets.remove(anim.trigger, el.dataset.v); animPlay = 'tiles'; }
  else if (act === 'add') { anim = { ...ANIM_LIST, view: 'picker' }; animPlay = 'tiles'; }
  else if (act === 'back') {
    if (anim.view === 'editor') { anim = { ...anim, view: 'picker', tab: anim.tab }; animPlay = 'tiles'; }
    else anim = { ...ANIM_LIST, tab: anim.tab };
  } else if (act === 'open') {
    // A row that left its preset opens on its values, one on a preset opens the picker.
    const a = rows[i];
    anim = { ...ANIM_LIST, view: a.preset === 'custom' ? 'editor' : 'picker', i, trigger: a.trigger, tab: TABS[a.trigger].includes(anim.tab) ? anim.tab : TABS[a.trigger][0] };
    if (anim.view === 'picker') animPlay = 'tiles';
  } else if (act === 'remove') { const bk = B(sel.sid, sel.bid); animEdit('Remove animation', (l) => { if (bp === 'mobile' && l[i].phone) bk.animPhoneGone = true; l.splice(i, 1); }); return; }
  else if (act === 'eye') { animEdit(rows[i].off ? 'Turned animation on' : 'Turned animation off', (l) => { const a = { ...l[i] }; if (a.off) delete a.off; else a.off = true; l[i] = a; }); return; }
  else if (act === 'play') { if (!rows[i ?? anim.i]?.off) animPreview(rows[i ?? anim.i]); return; }
  else if (act === 'menu') anim.menu = !anim.menu;
  else if (act === 'trigger') { anim = { ...anim, trigger: el.dataset.v, menu: false }; animPlay = 'tiles'; }
  else if (act === 'gear') { anim = { ...anim, view: 'editor', tab: TABS[anim.trigger].includes(anim.tab) ? anim.tab : TABS[anim.trigger][0] }; renderBlockPanel(); stageOnOpen(); return; }
  else if (act === 'blank') {
    const a = newAnimation(anim.trigger);
    const at = anim.i ?? rows.length;
    animEdit('Start blank', (l) => { animPlace(l, at, a); });
    anim = { ...anim, view: 'editor', i: at, menu: false, tab: TABS[a.trigger].includes(anim.tab) ? anim.tab : TABS[a.trigger][0] };
  } else if (act === 'tab') anim.tab = el.dataset.v;
  else if (act === 'sel') { openAnimOptions('sel', el, { key: el.dataset.key }); return; }
  else if (act === 'listacts' || act === 'rowacts') { openAnimOptions(act === 'listacts' ? 'list' : 'row', el, { i }); return; }
  else if (act === 'edge') { animSet(el.dataset.key, el.dataset.v); return; }
  else if (act === 'reset') { const k = el.dataset.key; document.activeElement?.blur(); animSet(k, k.includes(':') ? REST[parseInt(k.split(':')[1], 10)] : defaultOf(animRows()[anim.i], k)); return; }
  renderBlockPanel();
}
// A tile: a new row, or this row takes the preset. It plays at once and the tile stays chosen.
function animPick(id) {
  const a = id === 'custom' ? null : tileRow(id), at = anim.i ?? animRows().length;
  if (!a) return;
  anim = { ...anim, i: at, menu: false };
  animEdit(`Animation ${savedPresets.find(anim.trigger, id)?.name ?? id}`, (l) => { animPlace(l, at, a); });
  animPreview(a);
}
// A pick: a new row, or on this row. On a phone it stays the phone's alone, and desktop keeps its row.
function animPlace(l, at, a) {
  const named = l[at]?.name; // a row's own name stays when it takes another preset (anim-name.js)
  if (bp === 'mobile' && l[at]) l[at] = { ...l[at], phone: ownOf(a) };
  else l[at] = l[at]?.phone ? { ...a, phone: l[at].phone } : a;
  if (named && !l[at].name) l[at] = { ...l[at], name: named };
}
// One value, in the layout being edited.
function animPut(l, i, key, v) {
  if (bp !== 'mobile') { l[i] = { ...l[i] }; animWrite(l[i], key, v); return; }
  const was = rowOn(l[i], 'mobile'), now = { ...was };
  animWrite(now, key, v);
  const own = { ...l[i].phone, preset: 'custom', [key]: v };
  for (const k of ['bounce', 'custom']) if (now[k] !== was[k]) own[k] = now[k];
  l[i] = { ...l[i], phone: own };
}
function animWrite(a, key, v) {
  if (key !== 'reduced') a.preset = 'custom'; // With less motion leaves the row's preset as it is
  if (key.includes(':')) { const [k, n] = key.split(':'); a[k] = [...a[k]]; a[k][parseInt(n, 10)] = v; return; }
  if (key === 'ease' && v === 'Custom') a.custom = customStart(a); // from the ease it leaves
  a[key] = v;
  if (key === 'ease' && v === 'Spring') a.bounce ??= '0.3';
}
// After a change the stage square stays still, on every trigger; the mouse on the stage plays it (CAP-T15STAGE2.json, CAP-T15STAGE6-*.json).
function animSet(key, v) {
  const own = B(sel.sid, sel.bid).animations?.[anim.i]?.name; // a named row's step says its name (anim-name.js)
  animEdit(own ? `Changed ${own}` : `Animation ${key}`, (l) => { animPut(l, anim.i, key, v); });
}
blockPanel.addEventListener('change', (e) => {
  const input = e.target.closest('[data-afield]');
  if (!input || !sel || anim.i == null) return;
  const a = animRows()[anim.i], key = input.dataset.afield;
  if (key === 'snap' || key === 'stay' || key === 'hoverPause') { animSet(key, input.checked); return; }
  if (key === 'custom') { const c = input.value.split(',').map(Number); if (c.length === 4 && c.every(Number.isFinite)) animSet(key, c.join(', ')); else { input.blur(); renderBlockPanel(); } return; }
  const cur = key.includes(':') ? a[key.split(':')[0]][parseInt(key.split(':')[1], 10)] : a[key] ?? defaultOf(a, key);
  let v = key === 'repeat' ? repeatTyped(input.value) : typed(input.value, cur); // a Loop's Repeat (anim-loop-count.js)
  if (key === 'stagger' && v != null) v = `${splitStep({ stagger: v })}s`; // held to 0.01..0.5 s
  if (key === 'max' && v != null) v = `${tiltMax({ max: v })}°`; // Tilt's Max angle, held to 2..30
  if (key === 'wait' && v != null) v = `${waitOf({ wait: v })}s`; // a Loop's Wait between rounds, held to 0..10 s (loop-wait.js)
  input.blur();
  if (v == null || v === cur) { renderBlockPanel(); return; }
  const twin = scaleLinked(B(sel.sid, sel.bid), 'pose') && poseTwin(key); // a linked Scale pair: both, one step (scale-link.js)
  if (twin) animEdit(`Animation ${key}`, (l) => { animPut(l, anim.i, key, v); animPut(l, anim.i, twin, v); });
  else animSet(key, v);
});
// A row's own name (anim-name.js): its box in the list, and each rename one undo step on the model's row, not its phone values.
bindAnimRename(blockPanel, {
  row: (i) => (sel ? animRows()[i] : null),
  rename: (i, text) => { const r = sel && B(sel.sid, sel.bid).animations?.[i] && { ...B(sel.sid, sel.bid).animations[i] }, label = r && setRowName(r, text); if (label) animEdit(label, (l) => { l[i] = r; }); },
  back: () => { animStopPreview(); anim = { ...ANIM_LIST, tab: anim.tab }; renderBlockPanel(); },
});
// The preset name in the editor's foot: Enter saves, Escape leaves it and the panel stays. Delete on a focused Saved tile removes it.
blockPanel.addEventListener('input', (e) => { if (e.target.matches('[data-anim-name]')) anim.naming = e.target.value; });
blockPanel.addEventListener('keydown', (e) => {
  if (!sel) return;
  const named = e.target.matches('[data-anim-name]') && { Enter: 'savename', Escape: 'cancelname' }[e.key];
  const gone = e.key === 'Delete' && e.target.closest('.an-tile[data-saved]');
  if (!named && !gone) return;
  e.preventDefault(); e.stopPropagation();
  if (named) { animAction({ dataset: { anim: named } }); return; }
  animAction({ dataset: { anim: 'unsave', v: gone.dataset.animTile } });
  blockPanel.querySelector('.an-tile[data-saved] input, .an-tile input')?.focus();
});
// Enter takes the value and keeps the focus, and with it Reset (CAP-L6RESET.json). The blur fires the change, which draws the panel again.
blockPanel.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.matches('[data-afield]')) return;
  const key = e.target.dataset.afield;
  e.target.blur();
  blockPanel.querySelector(`[data-afield="${key}"]`)?.focus();
});
// Reset shows only while its field has focus (CAP-L6RESET.json), so the press must leave the focus there.
blockPanel.addEventListener('mousedown', (e) => { if (e.target.closest('.sc-reset')) e.preventDefault(); });
const CORNER_RANGE = [0, 1000];
const caretAtEnd = (i) => { if (!i) return; i.focus(); if (i.selectionStart !== null) i.setSelectionRange(i.value.length, i.value.length); }; // a checkbox has no selection: it takes the focus only
// A drag on a field's edge moves its value, one undo step when let go. A click does nothing.
blockPanel.addEventListener('pointerdown', (e) => {
  const hit = e.target.closest('.sc-hit');
  if (!hit || !sel) return;
  e.preventDefault();
  const box = hit.closest('.sc-box'), input = box.querySelector('input'), x0 = e.clientX, start = input.value, before = JSON.stringify(model), b = B(sel.sid, sel.bid);
  const key = input.dataset.afield, dk = input.dataset.design, corner = input.dataset.shape === 'radius';
  if (corner && input.value === 'Mixed') return;
  let moved = false;
  // The ring, <>, Reset and the bar show while it moves (CAP-T6FIELDS.json).
  const shown = (v, range, off) => {
    box.classList.add('is-scrub');
    box.querySelector('.sc-reset')?.classList.toggle('is-on', off);
    const bar = box.querySelector('.sc-bar i');
    if (bar && range) bar.style.transform = `translateX(${barAt(v, range)}%)`;
  };
  const move = (ev) => {
    const dx = ev.clientX - x0;
    if (!moved && !dx) return;
    moved = true;
    if (corner) {
      const v = Math.max(0, Math.min(1000, Math.round(parseFloat(start) + dx * 0.4))), cur = cornerFor(b, bp).corners;
      input.value = `${v}px`;
      writeCorner(b, cur ? cur.map(() => v) : null, v);
      renderSectionDom(sel.sid);
      shown(v, CORNER_RANGE, v !== 0);
    } else if (key) {
      let v = scrubbed(start, dx, key);
      const pose = /:(\d)/.exec(key);
      // A drag stops at its bar's ends, as Design's: Opacity 100%, Scale 0 and 200%, Offset 1,000px, Skew 60°, read twice
      // (CAP-T15FIELDS2.json), Rotate -360° and 360° (CAP-Y2BAR.json, R1 and R2). A value typed past an end moves from the bar's
      // end, as on Design (CAP-T15FIELDENDS.json); inferred here.
      if (pose) {
        const [lo, hi] = POSE_RANGE[pose[1]], s0 = parseFloat(String(start).replace(/,/g, '')), n = parseFloat(v), unit = String(v).replace(/^-?[\d.]+/, '');
        const at = Math.min(hi, Math.max(lo, s0));
        v = `${Math.min(hi, Math.max(lo, Math.round((at + n - s0) * 10) / 10))}${unit}`;
      }
      input.value = commas(v);
      animPut(b.animations, anim.i, key, v);
      const twin = scaleLinked(b, 'pose') && poseTwin(key), tIn = twin && blockPanel.querySelector(`input[data-afield="${twin}"]`);
      if (twin) { animPut(b.animations, anim.i, twin, v); if (tIn) tIn.value = commas(v); }
      syncAnimView(b);
      shown(v, pose && POSE_RANGE[pose[1]], pose ? v !== REST[pose[1]] : v !== defaultOf(animRows()[anim.i], key));
    } else {
      // A drag stops at its bar's ends: Scale 0 and 200%, Offset 1,000px, Skew 60° (CAP-T15CHEAP.json). A value typed past an
      // end moves from the bar's end: Rotate 400° dragged +20px is 360°, -20px 352°, Scale 900%
      // -20px 192%, Offset 5,000px +20px 1,000px (CAP-T15FIELDENDS.json, two runs alike).
      const f = DESIGN_FIELDS.find((x) => x[0] === dk), s0 = parseFloat(start.replace(/,/g, '')), [lo, hi] = designRange(dk) || [f[3], f[4]];
      const v = Math.min(hi, Math.max(lo, Math.round((Math.min(hi, Math.max(lo, s0)) + dx * 0.4) * 10) / 10)), bag = designBag(bp);
      input.value = designText(dk, v);
      const twin = scaleLinked(b, 'design') && designTwin(dk), tIn = twin && blockPanel.querySelector(`input[type="text"][data-design="${twin}"]`);
      b[bag] = { ...(b[bag] || {}), [dk]: v, ...(twin ? { [twin]: v } : {}) };
      if (tIn) tIn.value = designText(twin, v);
      renderSectionDom(sel.sid);
      shown(v, designRange(dk), v !== DESIGN_DEFAULTS[dk]);
    }
  };
  // Let go: the focus goes to the input, the caret at its end, and the bar goes.
  const up = (m) => {
    if (m.type === 'keydown' && m.key !== 'Escape') return;
    for (const [o, t, f] of on) o?.removeEventListener(t, f, true);
    if (!moved) return; // Escape before any move is the field's own
    box.classList.remove('is-scrub');
    // Escape or a cancel mid-scrub puts the model back from before the press and redraws it, no undo step; the panel stays open.
    if (m.type !== 'pointerup') {
      if (m.type === 'keydown') { m.preventDefault(); m.stopImmediatePropagation(); }
      model = JSON.parse(before);
      renderSectionDom(sel.sid);
      renderBlockPanel();
      return;
    }
    if (corner) { commit(before, 'Corner'); renderBlockPanel(); caretAtEnd(blockPanel.querySelector('[data-shape="radius"]')); return; }
    // The drag is one undo step: the change takes the model from before it (CAP-T15CHEAP.json undo).
    if (dk) { rangeDrag = { before, fit: null }; input.focus(); input.dispatchEvent(new Event('change', { bubbles: true })); return; }
    commit(before, `Animation ${key}`);
    renderBlockPanel();
    caretAtEnd(blockPanel.querySelector(`input[data-afield="${key}"]`));
  };
  // The field holds the pointer: a let-go over the canvas iframe would otherwise never end the drag. A cancel ends it too.
  try { hit.setPointerCapture(e.pointerId); } catch {}
  const on = [[window, 'pointermove', move], [window, 'pointerup', up], [window, 'pointercancel', up], [window, 'keydown', up], [win, 'keydown', up]];
  for (const [o, t, f] of on) o?.addEventListener(t, f, true);
});
blockPanel.addEventListener('mouseover', (e) => {
  const st = e.target.closest?.('.an-stage');
  if (st && !st.contains(e.relatedTarget) && sel) { const a = animRows()[anim.i]; if (a) playStage(st.querySelector('.an-sq'), slowedRow(a)); return; } // once each time the mouse comes onto it (CAP-T15STAGE3.json, CAP-T15STAGE6-*.json)
  const t = e.target.closest?.('.an-tile[data-anim-tile]');
  if (!t || t.contains(e.relatedTarget)) return;
  const a = tileRow(t.dataset.animTile);
  if (a) playTile(t.querySelector('.an-sq'), a);
});
// A Loop's square stays at its End until the mouse leaves the stage (inferred: the read after leaving found it at rest).
blockPanel.addEventListener('mouseout', (e) => {
  const st = e.target.closest?.('.an-stage');
  if (st && !st.contains(e.relatedTarget) && animRows()[anim.i]?.trigger === 'loop' && animRows()[anim.i].type !== 'Ping Pong') releasePose(st.querySelector('.an-sq'));
});
let panelMoved = null; // the block whose panel was dragged; it stays where it was dropped
function placeBlockPanel() {
  if (!designOpen || !sel || panelMoved === designOpen) return;
  if (animPlaying || animPosed) return; // an animation moves the block, not its panel
  const el = blockEl(sel.bid);
  if (!el) return;
  // The box before Offset, Rotate and Scale: they move the block, not its panel, open or opened again (CAP-PANELSTILL.json, CAP-PANELSTILL2.json).
  const under = el.offsetParent.getBoundingClientRect(), left = under.left + el.offsetParent.clientLeft + el.offsetLeft, top = under.top + el.offsetParent.clientTop + el.offsetTop;
  const box = { left, top, right: left + el.offsetWidth, bottom: top + el.offsetHeight };
  const p = blockPanelPosition(box, frame.getBoundingClientRect(), stage.getBoundingClientRect(), blockPanel.offsetWidth || 320);
  // A child stays on its right and overlaps it at the window's edge (S3.json children panels).
  if (parentStack(sel.sid, sel.bid)) p.left = Math.min(box.right + frame.getBoundingClientRect().left - stage.getBoundingClientRect().left + 18, stage.getBoundingClientRect().width - 340);
  blockPanel.style.left = `${p.left}px`;
  blockPanel.style.top = `${p.top}px`;
  placeBlendList();
  formMessage.sync();
}
// The open Blend Mode list sits in the window, not in the panel's scroll, so a panel that ends above its foot does not cut
// it off (task-887cc77a0a475e92). It has its toggle's left and width, its top 1 under the toggle's, and when that runs past
// the window its foot stays 16 above the window's (CAP-T12BLENDFIT.json: Text 436 under a toggle at 435; Shape 584 under
// 728 at 1000 tall and 484 under 604 at 900, a 400 tall list). Where it goes when the panel scrolls under it is not read.
function placeBlendList() {
  const doc = blockPanel.hidden ? null : blockPanel.querySelector('.bp-blend-doc'), t = doc && blockPanel.querySelector('[data-blend-toggle]');
  if (!t) return;
  const r = t.getBoundingClientRect();
  doc.style.left = `${r.left}px`;
  doc.style.width = `${r.width}px`;
  doc.style.top = `${Math.min(r.top + 1, innerHeight - 16 - doc.offsetHeight)}px`;
}
blockPanel.addEventListener('click', (e) => {
  if (shapeUi?.kind === 'animopts') closeShapePop();
  const rd = e.target.closest('[data-design-reset]');
  if (rd && sel) { e.preventDefault(); const input = rd.parentElement.querySelector('input[data-design]'); input.value = DESIGN_DEFAULTS[rd.dataset.designReset]; input.dispatchEvent(new Event('change', { bubbles: true })); return; }
  const an = e.target.closest('[data-anim]');
  if (an && sel) { e.preventDefault(); animAction(an); return; }
  const tile = e.target.closest('[data-anim-tile]');
  if (tile && sel) { e.preventDefault(); animPick(tile.dataset.animTile); return; }
  if (e.target.closest('[data-blend-toggle]')) { blendOpen = !blendOpen; renderBlockPanel(); return; }
  const ds = e.target.closest('[data-dset]');
  if (ds && sel) {
    setDesign(ds.dataset.dset, ds.dataset.v || null);
    // A new fill opens its colours at once (CAP-T7DESIGN.json).
    if (ds.dataset.dset === 'background' && ds.dataset.v && B(sel.sid, sel.bid)?.type === 'video') { renderBlockPanel(); blockPanel.querySelector('[data-shape-act="bgColor"]')?.click(); }
    return;
  }
  const st = e.target.closest('[data-stack]');
  if (st && sel) { stackAct(st.dataset.stack); return; }
  const o = e.target.closest('[data-blend]');
  // A press on an option picks it, closes the list and puts the focus on the toggle (CAP-T12BLENDKEYS.json: T1, R1, R2).
  if (o && sel) { blendOpen = false; blendPrev.end(); setDesign('blend', o.dataset.blend === 'normal' ? null : o.dataset.blend); if (!blockPanel.hidden) blockPanel.querySelector('[data-blend-toggle]')?.focus({ preventScroll: true }); return; }
  if (blendOpen && !e.target.closest('.bp-listbox')) { blendOpen = false; renderBlockPanel(); }
  if (e.target.closest('[data-bpstyle-toggle]')) { bstyleOpen = !bstyleOpen; renderBlockPanel(); return; }
  const ssGo = e.target.closest('[data-bpstyle-edit], [data-ss-open]'); if (ssGo) { bstyleOpen = false; setSiteStyles(true); ssView = ssGo.dataset.ssOpen || 'Buttons'; renderSsPanel(); return; }
  if (e.target.closest('[data-fih-toggle]')) { const top = blockPanel.scrollTop; fihOpen = !fihOpen; renderBlockPanel(); blockPanel.scrollTop = top; blockPanel.querySelector('.bp-fih-grid')?.scrollIntoView({ block: 'nearest' }); return; }
  const fset = e.target.closest('[data-form-set]');
  if (fset && sel) { setFormDesign(fset.dataset.formSet, fset.dataset.v); return; }
  const bst = e.target.closest('[data-bpstyle]');
  if (bst && sel) { bstyleOpen = false; setButtonStyle(sel.sid, sel.bid, bst.dataset.bpstyle); return; }
  const bset = e.target.closest('[data-btn-set]');
  if (bset && sel) { setButtonView(bset.dataset.btnSet, bset.dataset.v); return; }
  const biat = e.target.closest('[data-btn-icon-at]');
  if (biat && sel) { setButtonIcon('at', biat.dataset.btnIconAt); return; }
  const bic = e.target.closest('[data-btn-icon]');
  if (bic && sel) { if (!bic.classList.contains('is-on')) setButtonIcon('icon', bic.dataset.btnIcon); return; }
  if (bstyleOpen && !e.target.closest('.bp-bs-list')) { bstyleOpen = false; renderBlockPanel(); }
  const l = e.target.closest('[data-link]');
  if (l && sel) { onLinkAction(l.dataset.link, l); return; }
  const t = e.target.closest('[data-btab]');
  if (!t) return;
  designTab = t.dataset.btab;
  const tb = sel && B(sel.sid, sel.bid), had = document.activeElement === t;
  if (tb) tabOfType.set(tabKey(tb, standinPanelOf), designTab);
  closeLinkPopover();
  closeShapePop(); // CAP-T7DESIGN.json
  renderBlockPanel();
  // A press keeps the focus on the tab it opened, through the redraw (CAP-T12DRAGMID.json TK, CAP-T12TABKEYS.json).
  if (had) blockPanel.querySelector(`[data-btab="${designTab}"]`)?.focus();
});

// The block panel's tab arrow keys: the rule and its reads are in tab-keys.js.
tabArrows(blockPanel, '[data-btab]');
// The Stroke, Thickness, Padding and Corner choices are one Tab stop each, moved by the arrow keys: stroke-keys.js.
strokeArrows(blockPanel);
// Every other choice group in the panel the same way (ours, not read): stroke-keys.js.
choiceArrows(blockPanel);
// Tab from the Corner field after typing keeps to the stop drawn before the value lands: stroke-keys.js.
cornerFieldTab(blockPanel);
// Space and Enter on the Background switch, and the Thickness range's keys under a second apart as one step: stroke-keys.js.
backgroundKeys(blockPanel); const thickJoin = thickKeys(blockPanel);
// Drag the panel by its header (U13). Tabs and other controls in the header still click. The panel
// holds the pointer: over the canvas iframe the moves would otherwise go to the iframe and the panel stop.
blockPanel.addEventListener('pointerdown', (e) => {
  const h = e.target.closest('[data-drag-panel], .sp-tabs');
  if (!h || e.target.closest('button') || e.button !== 0) return;
  e.preventDefault();
  const st = stage.getBoundingClientRect(), r = blockPanel.getBoundingClientRect();
  const dx = e.clientX - r.left, dy = e.clientY - r.top;
  blockPanel.setPointerCapture(e.pointerId);
  const move = (ev) => {
    // The limits follow the window, not the editor area (parity/findings/MARKS.json).
    blockPanel.style.left = `${Math.max(20, Math.min(ev.clientX - dx, innerWidth + 6 - r.width)) - st.left}px`;
    blockPanel.style.top = `${Math.max(22, Math.min(ev.clientY - dy, innerHeight + 22 - r.height)) - st.top}px`;
    panelMoved = designOpen;
  };
  const up = () => { for (const [t, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) window.removeEventListener(t, f); };
  for (const [t, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) window.addEventListener(t, f);
});

// The Stack's Design panel (S3.json panel), one undo step each. Direction and Position belong to
// the layout on screen; Gap, Padding, Background, Stroke and Corner to both.
let stackGapOpen = false, kidSizeOpen = null;
function stackAct(act) {
  const i = act.indexOf(':'), k = i < 0 ? act : act.slice(0, i), v = act.slice(i + 1);
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model);
  const here = bp === 'mobile' ? (b.phone ||= {}) : b;
  if (k === 'gapopen') { stackGapOpen = !stackGapOpen; renderBlockPanel(); return; }
  if (k === 'kidopen') { kidSizeOpen = kidSizeOpen === v ? null : v; renderBlockPanel(); return; }
  if (k === 'kid') { const [axis, val] = v.split(':'); kidSizeOpen = null; b[kidSizeKey(bp)] = { ...b[kidSizeKey(bp)], [axis]: val }; }
  if (k === 'dir') here.direction = v;
  if (k === 'pos') [here.posX, here.posY] = v.split(',');
  if (k === 'gap') { stackGapOpen = false; b.gap = v === 'fill' ? 'fill' : Number(v); }
  if (k === 'four') {
    if (v === '1') b.padFour = true;
    else { delete b.padFour; if (b.padding) b.padding = { t: b.padding.t, b: b.padding.t, l: b.padding.l, r: b.padding.l }; }
  }
  if (k === 'vpad') {
    // Four fields start from the two; back to two takes the top's and the right's (the way back is inferred).
    const bag = designBag(bp), cur = designFor(b, bp), d = (b[bag] ||= {}), y = cur.padY ?? 6, x = cur.padX ?? 6;
    if (v === '1') Object.assign(d, { padFour: true, padT: y, padR: x, padB: y, padL: x });
    else { d.padY = cur.padT ?? y; d.padX = cur.padR ?? x; for (const f of ['padFour', 'padT', 'padR', 'padB', 'padL']) delete d[f]; }
    renderSectionDom(sel.sid); commit(before, `padding on ${b.id}`); renderBlockPanel(); return;
  }
  if (k === 'cornerreset') { const bag = designBag(bp), d = (b[bag] ||= {}); d.corner = 0; if (bag === 'design') delete d.corners; else d.corners = null; }
  if (k === 'fill') b.design = { ...b.design, background: true };
  if (k === 'nofill' && b.design) delete b.design.background;
  if (k === 'corners') {
    const bag = designBag(bp), cur = designFor(b, bp), d = (b[bag] ||= {});
    // Back to one value: the top left one for all four.
    if (v === '1') { d.corners = Array(4).fill(cur.corner || 0); d.corner = 0; } else { d.corner = cur.corners?.[0] || 0; d.corners = null; if (bag === 'design') delete d.corners; }
  }
  renderSectionDom(sel.sid);
  commit(before, `${k} set on ${b.id}`);
  renderBlockPanel();
}
// Gap: any number in px, kept above zero, a unit ignored; words keep the last value. Padding and
// Corner: a bare number is px; Padding keeps another length unit as typed (S3.json gap, padding; stack-fields.js).
blockPanel.addEventListener('change', (e) => {
  const f = e.target.closest('input[data-stack-field]');
  if (!f || !sel) return;
  const b = B(sel.sid, sel.bid), k = f.dataset.stackField, before = JSON.stringify(model), raw = f.value.trim();
  if (k === 'gap') {
    const gap = stackGapValue(raw);
    if (gap != null) b.gap = gap;
  } else if (k === 'kw' || k === 'kh') {
    const val = kidSizeValue(raw);
    if (val) b[kidSizeKey(bp)] = { ...b[kidSizeKey(bp)], [k[1]]: val };
  } else if (k === 'corner' || /^c\d$/.test(k)) {
    const n = Math.max(0, parseFloat(raw));
    if (Number.isFinite(n)) {
      const bag = designBag(bp), cur = designFor(b, bp), d = (b[bag] ||= {});
      if (k === 'corner') { if (cur.corners) d.corners = Array(4).fill(n); else d.corner = n; } else { d.corners = [...cur.corners]; d.corners[Number(k[1])] = n; }
    }
  } else if (stackPadValue(raw)) {
    const val = stackPadValue(raw);
    const p = (b.padding ||= { t: '0px', r: '0px', b: '0px', l: '0px' });
    if (k === 'y') { p.t = val; p.b = val; } else if (k === 'x') { p.l = val; p.r = val; } else p[k] = val;
  }
  renderSectionDom(sel.sid);
  commit(before, `${k} set on ${b.id}`);
  renderBlockPanel();
});

// One design value of the selected block, as one undo step (null removes it).
function setButtonStyle(sid, bid, style) {
  const b = B(sid, bid);
  if (!b) return;
  const before = JSON.stringify(model);
  if (b.type === 'form') { formStep(b); setFormView(b, bp, 'buttonStyle', style === 'primary' && bp !== 'mobile' ? '' : style); }
  else if (style === 'primary') delete b.buttonStyle; else b.buttonStyle = style;
  renderSectionDom(sid);
  commit(before, `Button style ${style}`);
}
// A form's Button Alignment and First Input Highlight (FORMADD.json); left and none are the defaults.
function setFormDesign(key, v) {
  const b = B(sel.sid, sel.bid);
  if (!b) return;
  const before = JSON.stringify(model);
  const top = blockPanel.scrollTop;
  formStep(b);
  if (key === 'buttonAlign') setFormView(b, bp, key, v === 'left' && bp !== 'mobile' ? '' : v);
  else if (v === 'none') delete b[key]; else b[key] = v;
  renderSectionDom(sel.sid);
  commit(before, `Form ${key} ${v}`);
  blockPanel.scrollTop = top;
}
// Fit, Fill and Alignment of the view on screen (BUTTONDESIGN.json): the first change on the phone
// starts from what the phone was following, and later desktop changes leave it alone.
// The icon's rows (button-icon.js): each change one undo step.
function setButtonIcon(key, v) {
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model);
  setIcon(b, key, v);
  renderSectionDom(sel.sid);
  commit(before, key === 'at' ? 'Button icon place' : 'Button icon');
}
function setButtonView(key, v) {
  const b = B(sel.sid, sel.bid);
  const before = JSON.stringify(model);
  if (bp === 'mobile') {
    const o = b.btnMobile || { ...(b.fit ? { fit: true } : {}), ...(b.halign ? { align: b.halign } : {}) };
    if (key === 'fit') { if (v) o.fit = true; else delete o.fit; }
    if (key === 'align') { if (v === 'center') delete o.align; else o.align = v; }
    b.btnMobile = o;
  } else if (key === 'fit') { if (v) b.fit = true; else delete b.fit; } else if (v === 'center') delete b.halign; else b.halign = v;
  renderSectionDom(sel.sid);
  commit(before, `Button ${key} set on ${b.id}`);
}
// A text block's rows follow its box (BLOCKDESIGN.json): they grow when the text no longer fits, and
// fall by what the fit fell. A block made taller by hand keeps the rest: 8 rows, fit 3 to 2, gives 7.
const FIT_KEYS = new Set(['background', 'stroke', 'strokeSize', 'strokePx', 'pad', 'padY', 'padX', 'padT', 'padB', 'padL', 'padR', 'cols', 'colGap', 'dropCap', 'dropLines', 'callout']);
function designChange(b, keys, change, fitBefore = null) {
  // A video's rows follow its height by the rule of a code block's, and what is below it goes along (CAP-T7DESIGN2.json, CAP-T7DESIGN3.json, CAP-T7ORDER.json).
  if (b.type === 'video' && keys.some((k) => FIT_KEYS.has(k))) {
    const was = codeHeight(b);
    change();
    renderSectionDom(sel.sid);
    fitRows(b, was);
    return;
  }
  if (b.type === 'form') return formDesignStep(b, change);
  const s = S(sel.sid), fits = (b.type === 'text' || b.type === 'social') && keys.some((k) => FIT_KEYS.has(k));
  const was = fitBefore ?? (fits ? contentRows(b, measure(feEl(sel.sid))) : 0);
  change();
  renderSectionDom(sel.sid);
  if (!fits) return;
  const now = contentRows(b, measure(feEl(sel.sid))), a = lay(b).area, rows = a[2] - a[0];
  const next = Math.max(now, now < was ? rows - (was - now) : rows);
  if (next === rows) return;
  const lowest = () => Math.max(...s.blocks.map((o) => o.layout[bp].area[2])), before = lowest();
  a[2] = a[0] + next;
  if (next < rows) s.rows[bp] -= before - lowest(); else growRows(s);
  renderSectionDom(sel.sid);
}
function setDesign(k, v) {
  const b = B(sel.sid, sel.bid), was = designFor(b, bp), def = b.type === 'shape' ? 'M' : 'S'; if (k === 'strokeSize' && v === 'custom' && was.strokeSize !== 'custom' && !(was.strokeSize == null && was.strokePx != null)) { if (!thickOn(b)) thickCustom = { id: b.id, bp, from: was.strokeSize || def }; renderBlockPanel(); return; }
  if (k === 'strokeSize' && thickOn(b) && (was.strokeSize || def) === v) { thickCustom = null; renderBlockPanel(); return; } // back on the stored size: no step
  const before = JSON.stringify(model);
  const bag = designBag(bp);
  designChange(b, [k], () => {
    const d = { ...(b[bag] || {}) };
    // Removing a value on the phone is a value too: desktop's would flow back in (PERLAYOUT.json).
    if (v == null && bag === 'designMobile') d[k] = k === 'blend' ? 'normal' : '';
    else if (v == null) delete d[k];
    else d[k] = v;
    // Custom starts from the size it leaves (BLOCKDESIGN.json).
    const cur = designFor(b, bp);
    // Add fill after a Reset on a video shows what Reset left: no fill, a black stroke (CAP-T7COLOR.json, CAP-T7COLOR4.json).
    if (k === 'background' && v && b.type === 'video') { if (cur.bgColor === '') d.bgClear = 1; if (cur.strokeColor === '') d.strokeColor = 'rgb(0, 0, 0)'; }
    // From S, M or L that size's own, not an older custom value (CAP-T12PADKEYS.json: S then custom shows 3% after an earlier 12%).
    if (k === 'pad' && v === 'custom') { const left = cur.pad === 'custom' ? null : PAD_PCT[cur.pad || 'M']; d.padY = left ?? cur.padY ?? 6; d.padX = left ?? cur.padX ?? 6; }
    if (k === 'strokeSize' && v === 'custom') { d.strokePx = cur.strokePx ?? STROKE_PX[def]; thickCustom = null; } // custom from a size stores nothing (above); a loaded strokePx with no strokeSize is kept as custom
    else if (k === 'strokeSize') thickCustom = null;
    if (Object.keys(d).length) b[bag] = d; else delete b[bag];
  });
  commit(before, `${k} set on ${b.id}`);
}
const blendOption = (el) => { const o = el?.closest?.('.bp-listbox [data-blend]'); return o && blockPanel.contains(o) ? o : null; };
blockPanel.addEventListener('pointerover', (e) => { const o = blendOption(e.target); if (o && sel && blendOpen) blendPrev.hover(sel.bid, o.dataset.blend); });
blockPanel.addEventListener('pointerout', (e) => { if (!blendOption(e.relatedTarget)) blendPrev.end(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') blendPrev.end(); }, true);

// Image Layout, Inline or Poster (image-layout-poster.js), one undo step each.
blockPanel.addEventListener('click', (e) => {
  const m = e.target.closest('[data-image-layout]');
  if (!m || !sel) return;
  const b = B(sel.sid, sel.bid), v = m.dataset.imageLayout;
  if (!b || b.type !== 'image' || (b.imageLayout || 'inline') === v) return;
  const before = JSON.stringify(model);
  if (v === 'inline') delete b.imageLayout; else b.imageLayout = v; // not b.layout: that is the block's place on the grid
  renderSectionDom(sel.sid);
  commit(before, `image layout ${v} on ${b.id}`);
  renderBlockPanel();
});
// Image Fit, Fill and Shape (parity/findings/IMAGEMODES.json), one undo step each.
blockPanel.addEventListener('click', (e) => {
  const m = e.target.closest('[data-image-mode]');
  if (!m || !sel) return;
  const b = B(sel.sid, sel.bid);
  if (!b || b.type !== 'image' || (b.mode || 'fill') === m.dataset.imageMode) return;
  const before = JSON.stringify(model);
  if (m.dataset.imageMode === 'fill') delete b.mode; else b.mode = m.dataset.imageMode;
  renderSectionDom(sel.sid);
  commit(before, `image mode ${m.dataset.imageMode} on ${b.id}`);
  renderBlockPanel();
});

// The arrow keys move through the Shape view's tabs and tiles, Enter or Space picks (shape-grid-keys.js); the style popup's too.
bindShapeGridKeys(blockPanel);
// Image Corner (Fit and Fill) goes through the shape's fields below. Overlay, Lightbox and Stretch
// The Shape picker (IMAGESHAPES.json): opens on the chosen shape's tab; a tab only changes the list.
blockPanel.addEventListener('click', (e) => {
  const nav = e.target.closest('[data-image-nav]'), tab = e.target.closest('[data-image-tab]'), pick = e.target.closest('[data-image-shape]');
  if ((!nav && !tab && !pick) || !sel) return;
  const b = B(sel.sid, sel.bid);
  if (nav) { imageView = nav.dataset.imageNav === 'shape' ? imageShapeById(b.imageShape).tab : null; renderBlockPanel(); blockPanel.scrollTop = 0; return; }
  if (tab) { imageView = tab.dataset.imageTab; renderBlockPanel(); blockPanel.scrollTop = 0; return; }
  const id = pick.dataset.imageShape;
  if ((b.imageShape || 'circle') === id) return;
  setShape((x) => { if (id === 'circle') delete x.imageShape; else x.imageShape = id; }, `image shape ${id}`);
});
// (parity/findings/IMAGEDESIGN.json), one undo step each: off, Overlay keeps its color and blend.
blockPanel.addEventListener('change', (e) => {
  const f = e.target.closest('input[data-image-set]');
  if (!f || !sel) return;
  e.stopImmediatePropagation();
  setShape((b) => { if (f.checked) b[f.dataset.imageSet] = true; else delete b[f.dataset.imageSet]; }, `${f.dataset.imageSet} ${f.checked ? 'on' : 'off'}`);
}, true);
// Zoom Lens Strength and Lens size (image-magnify.js), one undo step each; 2x and M are kept as no value.
blockPanel.addEventListener('click', (e) => {
  const a = e.target.closest('[data-lens-set]');
  if (!a || !sel) return;
  const [key, v] = a.dataset.lensSet.split(':'), field = key === 'size' ? 'lensSize' : 'lensStrength', val = key === 'size' ? v : Number(v);
  if ((B(sel.sid, sel.bid)[field] || (key === 'size' ? 'M' : 2)) === val) return;
  setShape((b) => { if (val === 'M' || val === 2) delete b[field]; else b[field] = val; }, `lens ${key} ${v}`);
  blockPanel.querySelector(`[data-lens-set="${key}:${v}"]`)?.focus();
});
// A Quote's Appear (CAP-DESIGNTAB-EFFECTS2.json): its list over the row, Site Default 20 above the row's top.
blockPanel.addEventListener('click', (e) => {
  const a = e.target.closest('[data-appear]');
  if (!a || !sel) return;
  if (shapeUi?.kind === 'appear') { closeShapePop(); return; }
  shapeUi = { kind: 'appear', bid: sel.bid, custom: null, rect: a.getBoundingClientRect(), opener: a };
  renderShapePop();
});
blockPanel.addEventListener('click', (e) => {
  const a = e.target.closest('[data-image-sel]');
  if (!a || !sel) return;
  if (shapeUi?.kind === 'imagesel' && shapeUi.key === a.dataset.imageSel) { closeShapePop(); return; }
  shapeUi = { kind: 'imagesel', key: a.dataset.imageSel, bid: sel.bid, custom: null, rect: a.getBoundingClientRect(), opener: a };
  if (a.dataset.imageSel === 'vblend') a.blur(); // No ring while its list is open (CAP-VBLEND.json list); a pick brings it back.
  renderShapePop();
});
// Image Effect (IMAGEEFFECT.json): a tile, a seg, a switch and Shuffle are one undo step each and the
// panel stays where it is. A slider moves the picture as it goes and is one step when let go.
function setEffect(change, label) {
  const top = blockPanel.scrollTop;
  setShape(change, label);
  blockPanel.scrollTop = top;
}
blockPanel.addEventListener('click', (e) => {
  const t = e.target.closest('[data-fx-nav],[data-fx-tile],[data-fx-shuffle],[data-fx-reset],[data-fx-group],[data-fx-seg],[data-fx-sel],[data-fx-more]');
  if (!t || !sel) return;
  const b = B(sel.sid, sel.bid), d = t.dataset;
  if ('fxMore' in d) {
    if (shapeUi?.kind === 'fxclip') { closeShapePop(); return; }
    shapeUi = { kind: 'fxclip', bid: sel.bid, custom: null, rect: t.getBoundingClientRect() };
    renderShapePop();
  } else if (d.fxNav) {
    if (d.fxNav === 'back') fxView = fxView === 'settings' ? 'list' : null; else fxView = d.fxNav;
    if (fxView !== 'settings') fxOpen = [];
    renderBlockPanel(); blockPanel.scrollTop = 0;
  } else if (d.fxTile) {
    if (d.fxTile === (b.effect?.kind || 'none')) return;
    setEffect((x) => { if (d.fxTile === 'none') delete x.effect; else x.effect = effectDefaults(d.fxTile); }, `image effect ${d.fxTile}`);
  } else if ('fxShuffle' in d) {
    setEffect((x) => { x.effect = shuffleEffect(x.effect); }, 'image effect shuffle');
  } else if ('fxReset' in d) {
    if (!b.effect || isEffectDefault(b.effect)) return;
    setEffect((x) => { x.effect = effectDefaults(x.effect.kind); }, 'image effect reset');
  } else if (d.fxGroup) {
    const top = blockPanel.scrollTop;
    fxOpen = fxOpen.includes(d.fxGroup) ? fxOpen.filter((g) => g !== d.fxGroup) : [...fxOpen, d.fxGroup];
    renderBlockPanel(); blockPanel.scrollTop = top;
  } else if (d.fxSeg) {
    if (b.effect[d.fxSeg] === d.fxVal) return;
    setEffect((x) => { x.effect[d.fxSeg] = d.fxVal; Object.assign(x.effect, EFFECTS[x.effect.kind].presets?.[d.fxSeg]?.[d.fxVal]); }, `image effect ${d.fxSeg} ${d.fxVal}`);
  } else {
    if (shapeUi?.kind === 'fxmenu') { closeShapePop(); return; }
    shapeUi = { kind: 'fxmenu', key: d.fxSel, bid: sel.bid, custom: null, rect: t.getBoundingClientRect(), opener: t };
    renderShapePop();
  }
});
let fxBefore = null;
blockPanel.addEventListener('input', (e) => {
  const r = e.target.closest('[data-fx-range]');
  if (!r || !sel) return;
  fxBefore ??= JSON.stringify(model);
  const b = B(sel.sid, sel.bid), v = Number(r.value), min = Number(r.min), max = Number(r.max);
  b.effect[r.dataset.fxRange] = v;
  const at = (x) => ((x - min) / (max - min)) * 100, zero = at(Math.max(min, Math.min(max, 0)));
  r.style.setProperty('--from', `${Math.min(zero, at(v))}%`); r.style.setProperty('--to', `${Math.max(zero, at(v))}%`);
  r.parentElement.querySelector('[data-fx-field]').value = v;
  const box = blockEl(sel.bid)?.querySelector('.imageEffectContainer');
  if (box) box.dataset.effect = effectData(b.effect);
});
blockPanel.addEventListener('change', (e) => {
  const r = e.target.closest('[data-fx-range]'), f = e.target.closest('[data-fx-field]'), s = e.target.closest('[data-fx-switch]');
  if ((!r && !f && !s) || !sel) return;
  if (r) { const before = fxBefore; fxBefore = null; if (before) { renderSectionDom(sel.sid); commit(before, `image effect ${r.dataset.fxRange}`); } return; }
  if (s) { setEffect((x) => { x.effect[s.dataset.fxSwitch] = s.checked; }, `image effect ${s.dataset.fxSwitch}`); return; }
  const key = f.dataset.fxField, n = parseFloat(f.value), v = Number.isNaN(n) ? B(sel.sid, sel.bid).effect[key] : Math.max(Number(f.dataset.min), Math.min(Number(f.dataset.max), Math.round(n)));
  setEffect((x) => { x.effect[key] = v; }, `image effect ${key}`);
  renderBlockPanel();
});
// Focal point (IMAGEDESIGN.json): a press or a drag on the thumbnail puts the point under the
// pointer, inside the picture; the canvas follows at once; an arrow key moves it by 0.1. One undo step.
const focalAt = (v) => Math.max(0, Math.min(1, v));
function showFocal(ring, xy) {
  ring.style.left = `${xy[0] * 100}%`; ring.style.bottom = `${(1 - xy[1]) * 100}%`;
  const img = doc?.getElementById(`block-${sel.bid}`)?.querySelector('.fluid-image-container img');
  if (img) img.style.objectPosition = `${xy[0] * 100}% ${xy[1] * 100}%`;
}
function writeFocal(before, xy) {
  const b = B(sel.sid, sel.bid);
  if (xy[0] === 0.5 && xy[1] === 0.5) delete b.focal; else b.focal = xy;
  renderSectionDom(sel.sid);
  markSpots(blockPanel, xy);
  if (JSON.stringify(model) !== before) commit(before, `focal point on ${b.id}`);
}
// A focal spot under the picture (focal-presets.js): the ring's store path, one undo step.
blockPanel.addEventListener('click', (e) => {
  const spot = e.target.closest('[data-focal-spot]'), ring = blockPanel.querySelector('.bp-focal');
  if (!spot || !ring || !sel) return;
  const before = JSON.stringify(model), xy = [...FOCAL_SPOTS[spot.dataset.focalSpot].xy];
  showFocal(ring, xy);
  writeFocal(before, xy);
});
blockPanel.addEventListener('pointerdown', (e) => {
  const fr = e.target.closest('.bp-pic-frame');
  if (!fr || !sel || e.button || e.target.closest('[data-hot-pin]')) return; // a hotspot's point drags itself (below)
  e.preventDefault();
  const ring = fr.querySelector('.bp-focal'), q = fr.getBoundingClientRect(), before = JSON.stringify(model);
  const at = (ev) => [focalAt((ev.clientX - q.left) / q.width), focalAt((ev.clientY - q.top) / q.height)];
  let xy = at(e);
  showFocal(ring, xy);
  const move = (ev) => { xy = at(ev); showFocal(ring, xy); };
  const up = (ev) => {
    fr.removeEventListener('pointermove', move); fr.removeEventListener('pointerup', up); fr.removeEventListener('pointercancel', up);
    removeEventListener('keydown', esc, true); kwin?.removeEventListener('keydown', esc, true);
    if (fr.hasPointerCapture(e.pointerId)) fr.releasePointerCapture(e.pointerId);
    // A cancelled drag, or Escape mid-drag, puts the point back where it was, with no undo step.
    if (ev.type !== 'pointerup') showFocal(ring, B(sel.sid, sel.bid).focal || [0.5, 0.5]); else writeFocal(before, xy);
    // Focus by script after a press: Chrome keeps :focus-visible from a Tab before it, so the press marks the ring until a
    // key or the blur (the 2px ring is for the keyboard only, ec7343b6).
    ring.dataset.pressed = ''; ring.addEventListener('blur', () => delete ring.dataset.pressed, { once: true });
    ring.focus({ focusVisible: false });
  };
  // Escape ends the drag as a cancel does; window capture runs before the block panel's own Escape.
  const esc = (ev) => { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); up(ev); };
  const kwin = doc?.defaultView;
  addEventListener('keydown', esc, true); kwin?.addEventListener('keydown', esc, true);
  // Captured: the pointer may cross the canvas, which is another document.
  fr.setPointerCapture(e.pointerId);
  fr.addEventListener('pointermove', move);
  fr.addEventListener('pointerup', up);
  fr.addEventListener('pointercancel', up);
});
blockPanel.addEventListener('keydown', (e) => {
  const ring = e.target.closest('.bp-focal'), step = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
  if (ring) delete ring.dataset.pressed;
  if (!ring || !step || !sel) return;
  e.preventDefault(); e.stopPropagation();
  const before = JSON.stringify(model), cur = B(sel.sid, sel.bid).focal || [0.5, 0.5], xy = [0, 1].map((i) => Math.round(focalAt(cur[i] + step[i]) * 1000) / 1000);
  showFocal(ring, xy);
  writeFocal(before, xy);
});
// Hotspots (image-hotspots.js): Add Hotspot, Remove, a field left, a point dragged on the stage or moved by an arrow, one
// undo step each. Escape mid-drag puts the point back with no step, as the focal point's ring.
function setHot(change, label) {
  const hs = (B(sel.sid, sel.bid).hotspots || []).map((h) => ({ ...h })), was = JSON.stringify(hs);
  change(hs);
  if (JSON.stringify(hs) === was) return;
  setButton((b) => { if (hs.length) b.hotspots = hs; else delete b.hotspots; }, label);
  renderBlockPanel();
}
blockPanel.addEventListener('click', (e) => {
  const add = e.target.closest('[data-hot-add]'), rm = e.target.closest('[data-hot-remove]');
  if (!sel || (!add && !rm)) return;
  const n = (B(sel.sid, sel.bid).hotspots || []).length;
  if (add) setHot((hs) => hs.push({ x: 0.5, y: 0.5 }), 'Hotspot added');
  else setHot((hs) => hs.splice(Number(rm.dataset.hotRemove), 1), 'Hotspot removed');
  blockPanel.querySelector(add ? `[data-hot="${n}:title"]` : '[data-hot-add]')?.focus();
});
blockPanel.addEventListener('change', (e) => {
  const f = e.target.closest('[data-hot]');
  if (!f || !sel) return;
  e.stopImmediatePropagation();
  const [i, key] = f.dataset.hot.split(':'), v = f.value.trim() ? f.value : '';
  f.blur();
  setHot((hs) => { if (!hs[i]) return; if (v) hs[i][key] = v; else delete hs[i][key]; }, `Hotspot ${key} changed`);
}, true);
const hotPart = (v) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
blockPanel.addEventListener('pointerdown', (e) => {
  const pin = e.target.closest('[data-hot-pin]'), i = Number(pin?.dataset.hotPin), h = pin && sel && B(sel.sid, sel.bid).hotspots?.[i];
  if (!h || e.button) return;
  e.preventDefault();
  const q = pin.parentElement.getBoundingClientRect(), from = [h.x ?? 0.5, h.y ?? 0.5];
  let xy = from;
  const show = ([x, y]) => { pin.style.left = `${x * 100}%`; pin.style.top = `${y * 100}%`; };
  const move = (ev) => { xy = [hotPart((ev.clientX - q.left) / q.width), hotPart((ev.clientY - q.top) / q.height)]; show(xy); };
  const up = (ev) => {
    pin.removeEventListener('pointermove', move); pin.removeEventListener('pointerup', up); pin.removeEventListener('pointercancel', up);
    removeEventListener('keydown', esc, true);
    if (pin.hasPointerCapture(e.pointerId)) pin.releasePointerCapture(e.pointerId);
    if (ev.type !== 'pointerup') show(from);
    else setHot((hs) => { hs[i].x = xy[0]; hs[i].y = xy[1]; }, 'Hotspot moved');
    blockPanel.querySelector(`[data-hot-pin="${i}"]`)?.focus({ focusVisible: false });
  };
  const esc = (ev) => { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); up(ev); };
  addEventListener('keydown', esc, true);
  pin.setPointerCapture(e.pointerId);
  pin.addEventListener('pointermove', move);
  pin.addEventListener('pointerup', up);
  pin.addEventListener('pointercancel', up);
});
blockPanel.addEventListener('keydown', (e) => {
  const pin = e.target.closest('[data-hot-pin]'), d = e.shiftKey ? 0.1 : 0.02;
  const step = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
  if (!pin || !step || !sel) return;
  e.preventDefault(); e.stopPropagation();
  const i = Number(pin.dataset.hotPin);
  setHot((hs) => { if (!hs[i]) return; hs[i].x = hotPart((hs[i].x ?? 0.5) + step[0]); hs[i].y = hotPart((hs[i].y ?? 0.5) + step[1]); }, 'Hotspot moved');
  blockPanel.querySelector(`[data-hot-pin="${i}"]`)?.focus();
});
// Compare (image-compare.js): the switch, the After picture (20 MB at most), its alt text, the labels and Direction, one
// undo step each. A label left at its word is kept as no value; an empty one hides it.
blockPanel.addEventListener('click', (e) => {
  const add = e.target.closest('[data-compare-add]'), dir = e.target.closest('[data-compare-dir]');
  if (!sel || (!add && !dir)) return;
  if (add) { blockPanel.querySelector('[data-compare-file]').click(); return; }
  const v = dir.dataset.compareDir;
  setButton((b) => { if (v === 'vertical') b.compareDir = v; else delete b.compareDir; }, `Compare direction ${v}`);
  renderBlockPanel();
  blockPanel.querySelector(`[data-compare-dir="${v}"]`)?.focus();
});
blockPanel.addEventListener('change', async (e) => {
  const t = e.target;
  if (!sel || !t.matches?.('[data-compare-on], [data-compare], [data-compare-file]')) return;
  e.stopImmediatePropagation();
  if (t.matches('[data-compare-on]')) {
    setButton((b) => { if (t.checked) b.compare = true; else delete b.compare; }, `Compare ${t.checked ? 'on' : 'off'}`);
    renderBlockPanel();
    blockPanel.querySelector('[data-compare-on]')?.focus();
    return;
  }
  if (t.matches('[data-compare]')) {
    const k = t.dataset.compare, v = t.value, word = { beforeLabel: 'Before', afterLabel: 'After', compareAlt: '' }[k];
    t.blur();
    setButton((b) => { if (v === word) delete b[k]; else b[k] = v; }, `Compare ${k} changed`);
    return;
  }
  const file = t.files[0];
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) { t.value = ''; fail('That picture is over 20 MB'); updateUi(); return; }
  const pic = await readPicture(file).catch(() => null);
  if (!pic) { t.value = ''; fail('That file is not a picture'); updateUi(); return; }
  setButton((b) => { b.compareSrc = pic.src; }, 'After picture added');
  renderBlockPanel();
}, true);
// Shape Corner radius and Stretch (parity/findings/SHAPEDESIGN.json), one undo step each.
// Corner is per layout (CAP-L6CORNER.json): four equal corners read as Uniform when the view comes back.
let cornerFour = null; // the block and view that just pressed Individual
function shownCorners(b) {
  const { corners: c, first } = cornerFor(b, bp), four = cornerFour === `${b.id}:${bp}`;
  return c && (four || new Set(c).size > 1) ? c : four ? Array(4).fill(first) : null;
}
function writeCorner(b, corners, one) {
  if (bp === 'mobile') {
    const d = { ...(b.designMobile || {}) };
    delete d.corner; delete d.corners;
    if (corners) d.corners = corners; else d.corner = one;
    b.designMobile = d;
    return;
  }
  delete b.corners; delete b.radius;
  if (corners) b.corners = corners; else if (one) b.radius = `${one}px`;
}
blockPanel.addEventListener('change', (e) => {
  const f = e.target.closest('input[data-shape]');
  if (!f || !sel) return;
  e.stopImmediatePropagation();
  const b = B(sel.sid, sel.bid);
  if (!b || (b.type !== 'shape' && b.type !== 'image')) return;
  const before = JSON.stringify(model);
  const typed = document.activeElement === f ? f.dataset.shape : null; // Enter keeps the focus, and with it Reset (CAP-L6RESET.json)
  // A typed non-number puts the stored value back, with no undo step.
  if ((f.dataset.shape === 'radius' || f.dataset.shape?.startsWith('corner:')) && f.value !== 'Mixed' && !Number.isFinite(parseFloat(f.value))) {
    renderBlockPanel();
    if (typed) blockPanel.querySelector(`input[data-shape="${typed}"]`)?.focus();
    return;
  }
  if (f.dataset.shape === 'radius') {
    if (f.value === 'Mixed') return;
    const v = Math.max(0, Math.min(1000, parseFloat(f.value) || 0)), cur = cornerFor(b, bp).corners;
    writeCorner(b, cur ? cur.map(() => v) : null, v);
  }
  if (f.dataset.shape?.startsWith('corner:')) writeCorner(b, shownCorners(b).map((v, n) => (n === Number(f.dataset.shape.slice(7)) ? Math.max(0, Math.min(1000, parseFloat(f.value) || 0)) : v)));
  if (f.dataset.shape === 'stretch') { if (f.checked) delete b.stretch; else b.stretch = false; }
  renderSectionDom(sel.sid);
  commit(before, `${f.dataset.shape} set on ${b.id}`);
  renderBlockPanel();
  if (typed) blockPanel.querySelector(`input[data-shape="${typed}"]`)?.focus();
}, true);
blockPanel.addEventListener('click', (e) => {
  const r = e.target.closest('[data-corner-reset]');
  if (!r || !sel) return;
  e.preventDefault();
  const input = r.parentElement.querySelector('input[data-shape="radius"]');
  input.value = '0'; // the default, and on a phone it stays the phone's own (CAP-L6CORNER.json)
  if (cornerFor(B(sel.sid, sel.bid), bp).corners) setShape((b) => writeCorner(b, null, 0), 'Reset corners');
  else input.dispatchEvent(new Event('change', { bubbles: true }));
});

// Social Links and Map (parity/findings/T11.json). The rows are one list for the whole site.
let socView = null, socErr = '';
function socialList() { return model.socialLinks || DEFAULT_SOCIAL; }
function changeSocialList(change, label) {
  const before = JSON.stringify(model);
  model.socialLinks = structuredClone(socialList());
  change(model.socialLinks);
  for (const s of model.sections) if (JSON.stringify(s.blocks).includes('"type":"social"')) renderSectionDom(s.id);
  commit(before, label);
  renderBlockPanel();
}
// A press that makes the icons shorter sets the rows to the fit; one that makes them taller only grows them to fit.
function setSocial(change, label) {
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model), s = S(sel.sid);
  const tall = () => blockEl(b.id)?.querySelector('.sqs-svg-icon--outer')?.offsetHeight || 0;
  const was = tall();
  change(b);
  renderSectionDom(sel.sid);
  const now = tall(), need = contentRows(b, measure(feEl(sel.sid))), a = lay(b).area, rows = a[2] - a[0], next = now < was ? need : Math.max(rows, need);
  if (next !== rows) {
    const lowest = () => Math.max(...s.blocks.map((o) => o.layout[bp].area[2])), low = lowest();
    a[2] = a[0] + next;
    if (next < rows) s.rows[bp] -= low - lowest(); else growRows(s);
    renderSectionDom(sel.sid);
  }
  commit(before, label);
  renderBlockPanel();
}
function setMap(change, label) {
  const before = JSON.stringify(model);
  change(B(sel.sid, sel.bid));
  renderSectionDom(sel.sid);
  commit(before, label);
  renderBlockPanel();
}
// Edit Form Fields (FORMFIELDS.json): one undo step per change. The block's rows follow the form.
let ffView = null, ffBefore = null;
// spare: the rows under the lowest block stay spare as it grows, the section taking as many rows as it does (Scrolling,
// CAP-ROWSSCROLLING.json and -2: area 3 > 6 takes section rows 8 > 11, two reads alike).
function setFormRows(b, s, need, spare = false) {
  const a = lay(b).area, rows = a[2] - a[0];
  if (need === rows) return;
  const lowest = () => Math.max(...s.blocks.map((o) => o.layout[bp].area[2])), low = lowest();
  a[2] = a[0] + need;
  if (need < rows) s.rows[bp] -= low - lowest();
  else { if (spare) s.rows[bp] += lowest() - low; growRows(s); }
  renderSectionDom(s.id);
}
// A Cmd+Z that takes a Scrolling block's Wave Intensity back up (it undoes a fall) gives it at least the rows that hold its
// line, as a growth to that value does, and the blocks below follow the foot. In the phone view: 180, 150 and 120 (1/2/8/10,
// 1/2/6/10, 1/2/6/10 kept as the line ran over), then the first Cmd+Z gives back 150 at 1/2/7/10, not the 1/2/6/10 the fall
// left, with a Text block from 6/2/8/10 at 7/2/9/10 and the section 8 rows; the next 180 at 1/2/8/10, the next the section
// as built (CAP-T12BELOW.json g, R1 and R2 alike, and CAP-T12DRAGEND.json g). On the desktop the same, and for a Cmd+Z that
// takes Text Size back up: at 1100, after presses 180 down to 0 one step at a time, the Cmd+Z back to 60 gives its 92 px
// line 1/2/5/26, not the 1/2/4/26 the fall left, and back to 150 1/2/7/26 with the Text block from 6/2/8/10 at 7/2/9/10 and
// the section 14 rows (CAP-T12SNUGFALL.json E1; ArrowLeft keys alike, CAP-T12SNUGSTEPS.json S2); at 1600, back to 60 after
// 0 gives 1/2/4/26 for the stored 1/2/3/26, a second Scrolling block on its top row and columns stretched by the same row
// (CAP-T12SHORT.json H, CAP-T12SHORTFALL.json HB and HE; HD back to 90 1/2/5/26 for 1/2/4/26), the same after a drag
// (CAP-T12DRAGKEPT.json D1 and D2; D3's Cmd+Z back to 150 finds a line that fits), and back to
// Medium after Small 1/2/8/26 for the stored 1/2/7/26 (CAP-T12SHORT.json I, CAP-T12SHORTFALL.json IB), each read twice alike.
// A Cmd+Z that takes the value down keeps the stored rows while they are no more than the restored line needs: back to 0
// after 150, 0 and 90 leaves the 1 row the fall left (CAP-T12TWIN.json x), back to 90 after 180 the 1/2/5/26 its growth
// made (CAP-T12DRAGJUMP.json JE), and a block as added, 1/2/3/26, stays (CAP-T12HANDUNDO.json X1; CAP-T12SHORT.json H's
// third). On the desktop a block with more rows than that, made taller by hand, takes the fall rule from the stored rows
// (setScrolling): its foot goes up by the line's fall, the line before the Cmd+Z less the restored one, snapped down to the
// pitch, at least 1 row, so the line can run over. Made 1/2/4/26, 150 then Cmd+Z gives 1/2/2/26 (CAP-T12SHORT.json A's
// third, CAP-T12HANDUNDO.json X2, X6, Bb, Bd); made 1/2/5/26 or 1/2/6/26 at 60, 180 then Cmd+Z 1/2/2/26 for a 94 px line
// (X4, X5); made 1/2/8/26 at 120, 1/2/6/26 (Yb); made back to its line's own 1/2/4/26 at 60, the stored rows (Ya). A
// block below follows the foot up from its stored area (X6: 8/2/10/10 to 6/2/8/10), a second Scrolling block on the top
// row stays (X2), and the section keeps the rows under the lowest block; R1 to R3 alike. Not read: the phone view, Text
// Size (only Wave Intensity is refitted down), Redo, a window other than 1600. Text Size's more takes a Cmd+Z back up as
// S, M and L do: back up to 5.6 rem after 3.7 gives 1/2/9/26 for the stored 1/2/8/26 (a 281 px line over 7 rows by 0.11 of
// a row; the desktop's give is a growth's), the Text block from 8/2/10/10 at 9/2/11/10 and the section 16 rows; back to
// 5 rem, whose line fits, the stored 1/2/8/26 (CAP-T12SIZERANGE.json TA and TB, two rounds alike). Not read either: after
// a phone fall of two steps, Text Size in the phone view, a drag on the Text Size range. A block left taller than its line
// keeps its rows in the phone view: G3's block made 1/2/12/10 by hand, the Cmd+Z back to 150 gives
// 1/2/12/10 again (CAP-T12REFIT3.json, R1 and R2 alike).
// lines: each Scrolling block's content height before the Cmd+Z (scrollLines), for the fall.
const scrollLines = () => new Map(model.sections.flatMap((s) => s.blocks.filter((b) => b.type === 'scrolling').map((b) => [b.id, scrollContent(b)])));
function refitScrollingUndone(prev, lines = new Map()) {
  const was = new Map(JSON.parse(prev).sections.flatMap((s) => s.blocks.map((b) => [b.id, b])));
  const up = (b, o) => (waveIn(b, bp) ?? 0) > (waveIn(o, bp) ?? 0) || (bp === 'desktop' && (b.size ?? 1.5) > (o.size ?? 1.5));
  const down = (b, o) => bp === 'desktop' && (waveIn(b, bp) ?? 0) < (waveIn(o, bp) ?? 0) && lines.has(b.id);
  for (const s of model.sections) for (const b of s.blocks) {
    const o = was.get(b.id);
    if (b.type !== 'scrolling' || !o || lay(b).hidden || !blockEl(b.id)?.offsetHeight) continue;
    const a = lay(b).area, rows = a[2] - a[0];
    if (up(b, o)) {
      const m = formPitch(b), fit = bp === 'desktop' ? contentRows(b, m) : Math.max(1, Math.ceil(contentRows(b, m, false, false, true) - 0.13));
      if (fit > rows) scrollRows(b, a, fit, false, false, s);
    } else if (down(b, o)) {
      const m = formPitch(b), fall = lines.get(b.id) - scrollContent(b);
      if (fall <= 0 || rows <= contentRows(b, m)) continue;
      const need = Math.max(1, Math.floor((rows * m.pitch - m.rg - fall) / m.pitch + 1e-6));
      if (need < rows) scrollRows(b, a, need, false, true, s);
    }
  }
}
// Newsletter's Undo and Redo (CAP-T12NLUNDO.json, its six reads all fit the rule pushed beside the predictions in
// CAP-T12NLUNDO-PREDICTED.json): a step that changes the block's content gives it the rows that content needs, ceil(x - 0.02),
// whatever they were before the step. A Title emptied as typed held 5 rows (CAP-T12NEWSLETTER.json titleEmpty) and comes
// back by Undo at 6. In the view being edited; the other view is not read (inferred: it stays).
// Only a step on what the reads changed: the fields of newsletterOf (text, Name Field, Layout, Alignment). A Design or Animation
// step, and a block hidden in this view (no height to read), keep their rows. Inferred: Undo back to the saved page can
// leave Save on when the rows it gives differ from the saved ones (not read).
function refitUndone(prev) {
  const was = new Map(JSON.parse(prev).sections.flatMap((s) => s.blocks.map((b) => [b.id, b])));
  const own = (b) => JSON.stringify(newsletterOf(b));
  for (const s of model.sections) for (const b of s.blocks) {
    const o = was.get(b.id);
    if (b.standin !== 'newsletter' || !o || own(o) === own(b) || lay(b).hidden || !blockEl(b.id)?.offsetHeight) continue;
    setFormRows(b, s, Math.max(1, Math.ceil(contentRows(b, formPitch(b), false, false, true) - 0.02)));
  }
}
const fitForm = (b, s) => setFormRows(b, s, contentRows(b, measure(feEl(sel.sid))));
// Quote's fields (CAP-T12QUOTE.json) and Newsletter's (CAP-T12NEWSLETTER.json): each key shows on the block at once, the
// rows follow the content both ways, and a field's edit is one undo step when the field is left.
const STANDIN_FIELDS = 'textarea[data-content="quote"], textarea[data-content="source"], [data-content^="nl"]';
// Text edits keep the whole-row shrink rule (CAP-T12QUOTEROWS.json, 6 to 4 at 4.93).
// Removing the caption or the phone name fields fits the remaining content, even
// from an undersized phone area (CAP-T12QUOTE, CAP-T12PHONERISE: 11 in 3 of 5
// reads from 8, both reads from 16). Stack with names rounds up on desktop
// (CAP-T12READS-D). On a phone Stack keeps the short area (CAP-T12PHONERISE2B).
function refitStandin(b, change, fit = false) {
  const x0 = contentRows(b, formPitch(b), false, false, true), rows = lay(b).area[2] - lay(b).area[0];
  change();
  renderSectionDom(sel.sid);
  const x = contentRows(b, formPitch(b), false, false, true), up = Math.max(1, Math.ceil(x - 0.02));
  if (fit) return setFormRows(b, S(sel.sid), up);
  setFormRows(b, S(sel.sid), x > x0 ? Math.max(rows, up) : up < rows ? Math.max(1, Math.floor(x + 0.02)) : rows);
}
let quoteBefore = null, standinIdle = 0;
blockPanel.addEventListener('input', (e) => {
  const t = e.target.closest(STANDIN_FIELDS);
  if (!t || !sel) return;
  const b = B(sel.sid, sel.bid), idles = b.standin === 'newsletter' && t.tagName === 'INPUT', pasted = idles && e.inputType === 'insertFromPaste';
  const step = () => { if (quoteBefore == null || document.activeElement !== t) return; const before = quoteBefore; quoteBefore = null; t.dataset.idled = '1'; commit(before, 'Newsletter changed'); };
  if (pasted) step();
  quoteBefore ??= JSON.stringify(model);
  const key = t.dataset.content, value = t.isContentEditable ? cleanMessage(t) : t.value;
  const removeCaption = key === 'source' && quoteOf(b).source && !value;
  refitStandin(b, () => { b[key] = value; }, removeCaption);
  // A pause in typing ends an undo step: the text so far is one step, what is typed after it the next (CAP-T12NLREADS1.json,
  // CAP-T12NLREADS2.json, CAP-T12NLGAP.json, Newsletter's Title and Button Text: keys 500 or 700 ms apart are one step, 1000 or
  // 1300 ms apart two; emptying the field does not split it). 850 ms, between the reads, is inferred, as is Form Name; the
  // rich text boxes and Quote were not read. A paste is a step of its own (ours, not read).
  clearTimeout(standinIdle);
  if (pasted) step(); else if (idles) standinIdle = setTimeout(step, 850);
});
// After such a step the field may be left with the text it had when it was entered, which fires no change: the rest commits here.
blockPanel.addEventListener('focusout', (e) => { const t = e.target; if (!t.dataset?.idled) return; delete t.dataset.idled; clearTimeout(standinIdle); if (quoteBefore != null) t.dispatchEvent(new Event('change', { bubbles: true })); });
let standinFlush = null, panelPress = false;
blockPanel.addEventListener('pointerdown', () => { panelPress = true; }, true);
window.addEventListener('pointerup', () => { panelPress = false; }, true);
blockPanel.addEventListener('change', (e) => {
  if (!e.target.closest(STANDIN_FIELDS) || quoteBefore == null) return;
  const before = quoteBefore, name = B(sel.sid, sel.bid)?.standin === 'newsletter' ? 'Newsletter' : 'Quote';
  quoteBefore = null;
  const go = () => { if (standinFlush !== go) return; standinFlush = null; commit(before, `${name} changed`); };
  standinFlush = go;
  // A bar press on a rich text box keeps its focus, and the press is its own step: commit now. Leaving it waits as above.
  if (e.target.isContentEditable && document.activeElement === e.target) { go(); return; }
  // A tick later, so a press on the other field has its focus first and the redraw leaves that field alone. A press
  // that left the field waits for its click: the redraw would take the switch or pick from under it.
  if (panelPress) window.addEventListener('pointerup', () => setTimeout(go), { once: true }); else setTimeout(go);
});
// CAP-T12PRESS-B and -C. Measure the artwork in flow, apart from the grid rows it can stretch.
// Archive gives back whole rows on a fall and rounds up on a rise. Menu's columns leave a section
// gap below the items (48px inferred from the typed menu, 7 rows; Centered fits the items, 10).
// Summary's count changes the wall immediately but leaves its area until the next press. Fit our
// own samples then. On a fall the nearest pitch to the content height fits the three Wall
// switches in this run. The oracle's sample posts vary between adds.
function tileRows(b, key, previous) {
  const content = blockEl(b.id).querySelector('.sqs-block-content');
  const height = content.offsetHeight;
  if (key === 'smItems' || (height === previous && b.label !== 'Summary')) return;
  const { rg, pitch } = formPitch(b);
  const foot = content.querySelector('.menu-layout-columns .menu-item') ? 48 : 0;
  const rows = (height + foot + rg) / pitch;
  let need = Math.ceil(rows - 0.02);
  if (height < previous && b.label === 'Archive') need = Math.floor(rows + 0.02);
  if (height < previous && b.label === 'Summary') need = Math.round(height / pitch);
  // CAP-T12PRESS-B ends at five rows even though the Carousel stretches them to 396.7px.
  // Fit the pager and text before the uniform thumbnails contribute their height to the grid.
  // Inferred from that one desktop switch. An image-only rail still needs its full height.
  if (bp === 'desktop' && b.label === 'Summary' && b.sp.smLayout === 'Carousel') {
    const image = content.querySelector('.summary-thumbnail-image:has(+ .summary-body)');
    if (image) need = Math.ceil((height - image.offsetHeight + rg) / pitch - 0.02);
  }
  setFormRows(b, S(sel.sid), Math.max(1, need));
}

// A stand-in panel's rows (standin-panels.js): each change keeps its value on the block, one undo step.
// A Pricing Plan's Elements switches move its rows on desktop: growth to what the content needs, a shrink by the content
// lost, in rows, rounded up (CAP-T12PPROWS-PREDICTED3.json, refit 2, frozen: 45 of 46 unseen in CAP-T12READS-H.json).
// A part off keeps the rows while the content left still needs more than the rows below them: Benefits off from 5 rows at
// 8 columns leaves 4.015 rows and keeps 5, read 3 of 3 (CAP-T12READS-H.json, CAP-T12SUMMARYSKEL.json's pp reads); the
// nearest drop read is 0.1 row under (Title off from 6 at 10 columns), so all 46 hold. On the phone the switch refits the phone only, in the
// phone's least row, 24 + the gap (its rows stretch): the parts lost with a row gap, in rows rounded up, come off whatever the
// content still needs, and a part back on adds them again (CAP-T12PPPHONE.json, -2.json, two reads of the same steps:
// Description off at rows of 24, 10 rows to 6; unscored; from a new plan's stretched rows, and a part back on, inferred).
function setStandinValue(key, v) {
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model), a = lay(b).area, phone = bp === 'mobile';
  const all = b.label === 'Pricing Plan' && PLAN_PARTS.some(([k]) => k === key) ? (phone ? phoneHeightAt(b.label, a[3] - a[1]) ?? b.phoneHeight : deskHeight(b.label, a[3] - a[1])) : undefined;
  const h0 = all === undefined ? 0 : planHeight(b, all);
  const tile = tileOf(b), fit = ['Menu', 'Archive', 'Summary'].includes(tile) && S(sel.sid).blocks.includes(b);
  const previous = fit ? blockEl(b.id).querySelector('.sqs-block-content').offsetHeight : 0;
  b.sp = { ...b.sp, [key]: v };
  if (all !== undefined) {
    const m = measure(feEl(sel.sid)), pitch = phone ? PHONE_ROW + m.rg : m.pitch, X = (h) => (h + m.rg) / pitch, x = X(planHeight(b, all)), rows = a[2] - a[0], up = Math.max(1, Math.ceil(x - 0.02));
    const h1 = planHeight(b, all), step = Math.ceil(X(Math.abs(h1 - h0)) - 0.02), lost = Math.ceil(X(h0) - x + 0.05);
    if (phone) { if (h1 !== h0) setFormRows(b, S(sel.sid), Math.max(1, rows + Math.sign(h1 - h0) * step)); }
    else setFormRows(b, S(sel.sid), x > X(h0) ? Math.max(rows, up) : x <= rows - 1 ? Math.max(1, rows - lost) : rows);
  }
  if (tile) renderSectionDom(sel.sid);
  if (fit) tileRows(b, key, previous);
  commit(before, `${b.label} ${key} changed`);
}
// Audio's Upload File (audio-block.js): a sound file from this computer is read into the block, nothing uploaded; one undo
// step. Over 20 MB, or not a sound file, a note says so and nothing is stored.
blockPanel.addEventListener('click', (e) => { if (sel && e.target.closest('[data-au-act="add"]')) blockPanel.querySelector('input[data-au-file]')?.click(); });
blockPanel.addEventListener('change', async (e) => {
  const f = e.target.closest('input[data-au-file]');
  if (!f || !sel) return;
  e.stopImmediatePropagation();
  const file = f.files[0], { sid, bid } = sel;
  f.value = '';
  blockPanel.querySelector('.bp-au-err')?.remove();
  if (!file) return;
  const got = await readAudioFile(file);
  // The note stays under the box until the next file or the panel's next drawing. It goes in after updateUi, whose
  // renderBlockPanel draws the panel anew and would take it straight back out.
  if (got.error) { note(got.error); updateUi(); blockPanel.querySelector('[data-au-act]')?.insertAdjacentHTML('afterend', `<p class="bp-au-err" role="alert">${escapeHtml(got.error)}</p>`); return; }
  const b = B(sid, bid);
  if (!b) return;
  const before = JSON.stringify(model);
  b.sp = { ...b.sp, auSrc: got.src, auName: got.name, auLength: got.length, auPeaks: got.peaks };
  renderSectionDom(sid);
  commit(before, 'Audio file added');
  renderBlockPanel();
}, true);
blockPanel.addEventListener('change', (e) => {
  const t = e.target.closest('input[data-sp-set], select[data-sp-set], input[data-sp-field], textarea[data-sp-field], .bp-rt[data-sp-field], input[data-sp-range]');
  if (!t || !sel) return;
  if (t.isContentEditable) { const v = cleanMessage(t), b = B(sel.sid, sel.bid); if (v !== (b.sp?.[t.dataset.spField] ?? '')) setStandinValue(t.dataset.spField, v); return; }
  if (t.tagName === 'SELECT') return setStandinValue(t.dataset.spSet, t.value);
  if (t.dataset.spSet) return setStandinValue(t.dataset.spSet, t.checked);
  if (t.dataset.spRange) return setStandinValue(t.dataset.spRange, Number(t.value));
  const f = t.dataset.spField;
  // Product's Corner radius boxes (ours, scout 16): a number from 0 to 1000 px, as the editor's other corner boxes (CORNER_RANGE),
  // kept with the unit the box shows (24px, or 24 in a corner's own box). A word stays, a number past the range is held to it,
  // and a role=alert line under the box says why, with the focus kept, as the number boxes below do.
  if (t.dataset.spRadius != null) {
    const n = typedNumber(t.value), [lo, hi] = CORNER_RANGE, to = Math.max(lo, Math.min(hi, n)), q = `input[data-sp-field="${f}"]`, name = t.getAttribute('aria-label');
    keepFocus(t, blockPanel, q, () => { if (Number.isFinite(n)) setStandinValue(f, `${+to.toFixed(2)}${t.dataset.spRadius}`); renderBlockPanel(); });
    const box = blockPanel.querySelector(q);
    if (!Number.isFinite(n)) sayUnder(box, `${name} takes a number from ${lo} to ${hi} px; it stays ${box?.value}.`);
    else if (to !== n) sayUnder(box, `${name} is at ${n > hi ? 'most' : 'least'} ${to} px; set to ${box?.value}.`);
    return;
  }
  if (t.dataset.min == null) return setStandinValue(f, t.value);
  // A number box (Number of Items, Items to Display, Column Width...) keeps the focus through the redraw, and a role=alert
  // line under its row says why it refused or held a typed value, as Site Styles' range boxes do (ours, scout 16).
  const n = Math.round(parseFloat(t.value)), lo = Number(t.dataset.min), hi = Number(t.dataset.max), to = Math.max(lo, Math.min(hi, n));
  const q = `input[data-sp-field="${f}"]`, name = t.getAttribute('aria-label'), unit = t.parentElement.querySelector('.bp-sp-px') ? ' px' : '';
  keepFocus(t, blockPanel, q, () => { if (Number.isFinite(n)) setStandinValue(f, to); renderBlockPanel(); }); // drawn again even with no change, so 99999 on 30 shows 30
  const box = blockPanel.querySelector(q);
  if (!Number.isFinite(n)) sayUnder(box, `${name} takes a number from ${lo} to ${hi}${unit}; it stays ${box?.value}.`);
  else if (to !== n) sayUnder(box, `${name} is at ${n > hi ? 'most' : 'least'} ${to}${unit}; set to ${to}.`);
});
blockPanel.addEventListener('input', (e) => {
  const r = e.target.closest('input[data-sp-range]');
  const f = r && blockPanel.querySelector(`input[data-sp-field="${r.dataset.spRange}"]`);
  if (f) f.value = r.value;
  if (r) r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min)) * 100}%`);
});
blockPanel.addEventListener('click', (e) => {
  const sv = e.target.closest('[data-sp-view]');
  if (sv && sel) { spView = sv.dataset.spView === 'back' ? null : { bid: sel.bid, label: sv.dataset.spView }; renderBlockPanel(); return; }
  // Product's image shape picker opens and closes its tiles; a pick re-draws the panel, which closes them.
  const pick = e.target.closest('[data-sp-pick]');
  // The tiles reach past the panel's foot (CAP-T12READS-E.json: 567 high at the picker's top left), so they sit fixed there.
  if (pick) { const l = pick.nextElementSibling, r = pick.getBoundingClientRect(); Object.assign(l.style, { left: `${r.left}px`, top: `${r.top}px` }); l.hidden = !l.hidden; return; }
  const t = e.target.closest('button[data-sp-set]');
  if (t && sel) setStandinValue(t.dataset.spSet, t.dataset.v);
});
wireMenuPatterns(blockPanel, (text) => { if (sel) setStandinValue('mnText', text); }); // Menu's Add buttons, a step each
// Newsletter's Show Name Field, Layout and Alignment: one undo step each, after the step of a field just left.
function setNewsletter(key, v) {
  standinFlush?.();
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model);
  const fit = b.nlName && (bp === 'mobile' ? key === 'nlName' && !v
    : key === 'nlLayout' && v === 'stack' && b.nlLayout !== v);
  refitStandin(b, () => { if (v) b[key] = v; else delete b[key]; }, fit);
  commit(before, 'Newsletter changed');
}
blockPanel.addEventListener('change', (e) => {
  const t = e.target.closest('input[data-nl-set]');
  if (t && sel) setNewsletter(t.dataset.nlSet, t.checked);
});
blockPanel.addEventListener('click', (e) => {
  const t = e.target.closest('button[data-nl-set]');
  if (t && sel) setNewsletter(t.dataset.nlSet, t.dataset.v);
});
// A Quote's Style (quote-style.js): one undo step a change; the block's rows follow the quote's new height.
blockPanel.addEventListener('click', (e) => {
  const t = e.target.closest('button[data-quote-style]');
  if (!t || !sel) return;
  const b = B(sel.sid, sel.bid), v = t.dataset.quoteStyle;
  if ((b.quoteStyle || '') === v) return;
  standinFlush?.();
  const before = JSON.stringify(model);
  refitStandin(b, () => { if (v) b.quoteStyle = v; else delete b.quoteStyle; });
  commit(before, 'Quote style');
});
// A Quote's Share Quote switch (quote-share.js): one undo step; the rows follow the row it adds or takes away.
blockPanel.addEventListener('change', (e) => {
  const t = e.target.closest('input[data-quote-share]');
  if (!t || !sel) return;
  standinFlush?.();
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model);
  refitStandin(b, () => { if (t.checked) b.quoteShare = true; else delete b.quoteShare; });
  commit(before, 'Share Quote');
});
// What a form's rows answer to: the form or its message, and any padding and stroke round it.
function formHeight(b) {
  const root = blockEl(b.id), lb = formView(b, bp).lightbox;
  const f = root.querySelector(lb ? '.lightbox-handle-wrapper' : '.form-wrapper:not(.form-lightbox .form-wrapper)');
  const c = root.querySelector('.sqs-block'), edge = c.offsetHeight - c.clientHeight;
  return Math.round((f.getBoundingClientRect().height + edge) * 10) / 10;
}
const formPitch = (b) => {
  const f = blockEl(b.id).querySelector('.sqs-block');
  f.style.display = 'none';
  const free = measure(f.closest('.fluid-engine'));
  f.style.display = '';
  return free;
};
const formBoxed = (b) => { const d = designFor(b, bp); return !formView(b, bp).lightbox && !!(d.background || d.stroke); };
// A form's rows settle one step late (FORMFIELDS.json, blockFits.rule). A step reads the form as the step before left
// it. If that changed the height, a rise makes the rows hold it, with 2px of give, and a fall takes them down when more
// than one row is spare. A form with Lightbox on has its own rule, and one with a Background or Stroke stays as it is.
function formStep(b) {
  const h = formHeight(b), last = b.formH?.[bp] ?? h;
  b.formH = { ...b.formH, [bp]: h };
  if (h === last || formView(b, bp).lightbox || formBoxed(b)) return;
  const { rg, pitch } = formPitch(b), rows = lay(b).area[2] - lay(b).area[0];
  const up = Math.ceil((h + rg - 2) / pitch), fall = Math.ceil((h - rg) / pitch);
  setFormRows(b, S(sel.sid), h > last ? Math.max(rows, up) : rows > fall + 1 ? fall : rows);
}
// A Background or Stroke going on drops the rows to a few and the block hugs what it holds: 3 on a new form. The reads
// from other rows have no rule, so they stand named (blockFits.boxed). Going off grows them to hold the block as it was.
function formDesignStep(b, change) {
  const wasBoxed = formBoxed(b);
  formStep(b);
  const h = b.formH[bp];
  change();
  renderSectionDom(sel.sid);
  const boxed = formBoxed(b);
  if (boxed === wasBoxed) return;
  const rows = lay(b).area[2] - lay(b).area[0], { rg, pitch } = formPitch(b);
  setFormRows(b, S(sel.sid), boxed ? Math.min(rows, 3) : Math.max(rows, Math.ceil((h + rg - 2) / pitch)));
}
// A delete fits at once: its reads found no rule to build (FORMFIELDS.json, lightbox.deleteThenOn).
function setForm(change, label, deleted = false) {
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model), form = b.type === 'form'; // or Newsletter's Post-Submit
  if (form) b.fields ||= [];
  if (!deleted && form) formStep(b);
  change(b);
  renderSectionDom(sel.sid);
  if (deleted && !formView(b, bp).lightbox) { fitForm(b, S(sel.sid)); b.formH = { ...b.formH, [bp]: formHeight(b) }; }
  commit(before, label);
  renderBlockPanel();
  blockPanel.scrollTop = Math.min(blockPanel.scrollTop, blockPanel.scrollHeight);
}
// Lightbox on: the rows lose what the form gave up, not down to the least that holds the button, so
// the count depends on the rows it had. Off: the rows stay until the next change (FORMFIELDS.json, lightbox).
function setFormLightbox(on) {
  const b = B(sel.sid, sel.bid), s = S(sel.sid), before = JSON.stringify(model), top = blockPanel.scrollTop;
  const h = on ? blockEl(b.id).querySelector(FORM_ON_PAGE).getBoundingClientRect().height : 0;
  if (!on) b.formH = { ...b.formH, [bp]: formHeight(b) }; // the form coming back is a rise the next step answers
  setFormView(b, bp, 'lightbox', on);
  // Lightbox on takes a Background off for good; a Stroke, Blend Mode and Blur stay (FORMFIELDS.json, lightbox.designSet).
  if (on && designFor(b, bp).background) { const bag = designBag(bp), d = { ...b[bag] }; if (bag === 'designMobile') d.background = false; else delete d.background; if (Object.keys(d).length) b[bag] = d; else delete b[bag]; }
  renderSectionDom(sel.sid);
  if (on) {
    const w = blockEl(b.id).querySelector('.lightbox-handle-wrapper'), hh = w.getBoundingClientRect().height;
    w.style.display = 'none';
    const free = measure(feEl(sel.sid));
    w.style.display = '';
    const a = lay(b).area, low = Math.max(...s.blocks.map((o) => o.layout[bp].area[2]));
    a[2] = Math.max(a[0] + 1, a[2] - Math.ceil((h - hh) / free.pitch));
    s.rows[bp] -= low - Math.max(...s.blocks.map((o) => o.layout[bp].area[2]));
    renderSectionDom(sel.sid);
  }
  commit(before, on ? 'Lightbox on' : 'Lightbox off');
  renderBlockPanel();
  blockPanel.scrollTop = top;
}
blockPanel.addEventListener('change', (e) => {
  if (sel && e.target.closest('[data-form-lightbox]')) setFormLightbox(e.target.checked);
  if (sel && e.target.closest('[data-form-lbtext]')) { const before = ffBefore; ffBefore = null; if (before) commit(before, 'Lightbox button text'); }
});
// The button's word shows as it is typed; the rows move only when its height does.
blockPanel.addEventListener('input', (e) => {
  const t = e.target.closest('[data-form-lbtext]');
  if (!t || !sel) return;
  ffBefore ??= JSON.stringify(model);
  const b = B(sel.sid, sel.bid), h = blockEl(b.id).querySelector('.lightbox-handle').offsetHeight;
  setFormView(b, bp, 'lightboxText', t.value);
  renderSectionDom(sel.sid);
  if (blockEl(b.id).querySelector('.lightbox-handle').offsetHeight !== h) fitForm(b, S(sel.sid));
});
// The field the open view edits: a field, or a follow-up of one of its options.
const ffField = (b) => { const [v, n, i, k] = ffView.split(':'); return v === 'ff-fu' ? followOf(b.fields[n], i)[k] : b.fields[n]; };
const ffOpen = () => /^ff-(edit|fu|opt):/.test(ffView || '');
let ffReturn = null; // where Back goes from Add Follow-Up and from a follow-up's editor
// While Edit Post-Submit is open the block shows what comes after a submit (FORMFIELDS.json, postSubmit).
function showFormPost(b) {
  const on = b?.type === 'form' && ffView === 'ff-post' ? blockEl(b.id)?.querySelector('.form-wrapper') : null;
  for (const w of on ? [on] : doc?.querySelectorAll('.form-wrapper.is-post-view') || []) w.classList.toggle('is-post-view', !!on);
  if (on) for (const w of doc.querySelectorAll('.form-wrapper.is-post-view')) if (w !== on) w.classList.remove('is-post-view');
  showPostHtml(on); // its HTML waits in a template until a send (form-post-html.js); here it shows, no script run
}
const setPost = (k, v, label) => setForm((b) => { b.post = { ...b.post, [k]: v }; }, label);
// Add Field and Add Follow-Up open with the focus on their first tile (ff-tile-keys.js).
function showFf(view) { ffView = view; renderBlockPanel(); blockPanel.scrollTop = 0; if (/^ff-(add|fuadd)/.test(view || '')) blockPanel.querySelector('.bp-ff-tile')?.focus({ preventScroll: true }); }
// A tile added from the keyboard puts the focus on the new field's Label: Add Field opens the field it added.
ffTileKeys(blockPanel, (t) => {
  if (t.dataset.ff.startsWith('tile:')) showFf(`ff-edit:${B(sel.sid, sel.bid).fields.length - 1}`);
  blockPanel.querySelector('[data-ff-field="label"]')?.focus({ preventScroll: true });
});
// A set or pasted questions add their fields at the end as one step; the list shows the first of them.
function addFormFields(list, label) {
  let at = 0;
  ffView = 'ff-list';
  setForm((b) => { at = b.fields.length; b.fields.push(...list); if (list.some((f) => f.kind === 'time')) model.siteStyles = seedZone(model.siteStyles); }, label);
  blockPanel.querySelector(`[data-ff="edit:${at}"]`)?.scrollIntoView({ block: 'nearest' });
}
// Paste Questions shows what Add will make as it is typed; Add waits for a list it can take.
blockPanel.addEventListener('input', (e) => {
  const t = e.target.closest('[data-ff-paste]');
  if (!t) return;
  const got = fieldsFromText(t.value), box = t.closest('.bp-ff-paste-box');
  box.querySelector('.bp-ff-paste-preview').innerHTML = got.fields.length || got.note ? pastePreviewHtml(got) : '';
  box.querySelector('[data-ff="paste-add"]').disabled = !!got.note || !got.fields.length;
});
blockPanel.addEventListener('click', (e) => {
  const a = e.target.closest('[data-ff]');
  if (!a || !sel || e.target.closest('.bp-ff-grip, .bp-ffo-grip')) return;
  const [act, arg, arg2, arg3] = a.dataset.ff.split(':'), n = Number(arg), o = Number(arg2);
  if (act === 'list') showFf('ff-list');
  else if (act === 'post') showFf('ff-post');
  else if (act === 'post-mode') setPost('redirect', arg === 'redirect', 'After Submission');
  else if (act === 'post-align') setPost('align', arg, 'Message alignment');
  else if (act === 'post-position') setPost('position', arg, 'Message position');
  else if (act === 'back') {
    closeLinkPopover();
    const [v, fn] = (ffView || '').split(':');
    showFf(v === 'ff-fu' || v === 'ff-fuadd' ? ffReturn : v === 'ff-opt' ? `ff-edit:${fn}` : ffView === 'ff-list' || ffView === 'ff-post' ? null : 'ff-list');
    // Back from the tiles puts the focus on the button that opened them.
    if (v === 'ff-add' || v === 'ff-fuadd') blockPanel.querySelector(v === 'ff-add' ? '[data-ff="add"]' : '[data-ff^="fu-add:"]')?.focus({ preventScroll: true });
  }
  else if (act === 'opt') showFf(`ff-opt:${n}:${o}`);
  else if (act === 'fu') { ffReturn = `ff-opt:${n}:${o}`; showFf(`ff-fu:${n}:${o}:${arg3}`); }
  else if (act === 'fu-add') { ffReturn = `ff-opt:${n}:${o}`; showFf(`ff-fuadd:${n}:${o}`); }
  else if (act === 'fu-tile') {
    const [, fn, oi] = ffView.split(':');
    setForm((b) => { ffView = `ff-fu:${fn}:${oi}:${addFollow(b.fields[fn], Number(oi), arg)}`; }, `${arg} follow-up added`);
    blockPanel.scrollTop = 0;
  }
  else if (act === 'fu-del') { ffView = `ff-edit:${n}`; setForm((b) => deleteFollow(b.fields[n], o, Number(arg3)), 'Follow-up deleted', true); blockPanel.scrollTop = 0; }
  else if (act === 'opt-del') { ffView = `ff-edit:${n}`; setForm((b) => deleteOption(b.fields[n], o), 'Option deleted', true); blockPanel.scrollTop = 0; }
  else if (act === 'add') showFf('ff-add');
  else if (act === 'edit') showFf(`ff-edit:${n}`);
  else if (act === 'tile') { ffView = 'ff-list'; setForm((b) => { b.fields.push(newField(arg)); if (b.fields.at(-1).kind === 'time') model.siteStyles = seedZone(model.siteStyles); }, `${arg} field added`); blockPanel.scrollTop = 0; }
  else if (act === 'set') addFormFields(setFields(arg), 'Field set added');
  // Paste Questions opens its box; Add makes the pasted fields (form-paste-fields.js).
  else if (act === 'paste') {
    const box = blockPanel.querySelector('.bp-ff-paste-box');
    box.hidden = !box.hidden;
    a.setAttribute('aria-expanded', String(!box.hidden));
    if (!box.hidden) box.querySelector('[data-ff-paste]').focus({ preventScroll: true });
  }
  else if (act === 'paste-add') {
    const got = fieldsFromText(blockPanel.querySelector('[data-ff-paste]')?.value);
    if (!got.note && got.fields.length) addFormFields(pastedFields(got.fields), 'Questions pasted');
  }
  else if (act === 'delete' || act === 'del') { ffView = 'ff-list'; setForm((b) => b.fields.splice(n, 1), 'Field deleted', true); blockPanel.scrollTop = 0; }
  else if (act === 'dup') { ffView = 'ff-list'; setForm((b) => b.fields.splice(n + 1, 0, JSON.parse(JSON.stringify(b.fields[n]))), 'Field duplicated'); blockPanel.scrollTop = 0; }
  else if (act === 'opt-add') setForm((b) => { const l = ffField(b).options; l.push(`Option ${l.length + 1}`); }, 'Option added');
  else if (act === 'max') setForm((b) => { const f = ffField(b); f.maxFiles = Math.max(1, (f.maxFiles || 1) + n); }, 'Max files');
});
// A typed value shows at once and makes its undo step when the field is left.
blockPanel.addEventListener('input', (e) => {
  const q = e.target.closest('[data-ff-post]');
  if (q && sel) {
    ffBefore ??= JSON.stringify(model);
    const b = B(sel.sid, sel.bid);
    if (b.type === 'form') formStep(b);
    b.post = { ...b.post, [q.dataset.ffPost]: q.isContentEditable ? cleanMessage(q) : q.value };
    renderSectionDom(sel.sid);
    showFormPost(b);
    if (q.dataset.ffPost === 'html') paintCode(q);
    return;
  }
  const t = e.target.closest('[data-ff-field],[data-ff-opt]');
  if (!t || !sel || !ffOpen()) return;
  ffBefore ??= JSON.stringify(model);
  formStep(B(sel.sid, sel.bid));
  const f = ffField(B(sel.sid, sel.bid));
  if (t.dataset.ffOpt != null) f.options[Number(t.dataset.ffOpt)] = t.value;
  else writeFieldText(f, t.dataset.ffField, t.value);
  renderSectionDom(sel.sid);
  if (t.dataset.ffField === 'label') blockPanel.querySelector('.bp-ff-title').textContent = t.value || t.placeholder || 'Hidden';
});
blockPanel.addEventListener('change', (e) => {
  if (sel && e.target.closest('[data-ff-post]')) {
    const before = ffBefore;
    ffBefore = null;
    if (before) commit(before, 'Post-submit changed');
    return;
  }
  if (!sel || !ffOpen()) return;
  if (e.target.closest('[data-ff-field],[data-ff-opt]')) {
    const t = e.target, k = t.dataset.ffField; // a refused Minimum, Maximum, Step, Character Limit or date bound shows the kept value again
    if (NUMBER_BOUNDS.includes(k) || k === LIMIT_KEY || k === 'earliest' || k === 'latest') t.value = fieldBoxText(ffField(B(sel.sid, sel.bid)), k);
    const before = ffBefore;
    ffBefore = null;
    if (before) commit(before, 'Field changed');
    return;
  }
  const kd = e.target.closest('[data-ff-kind]');
  if (kd) { setForm((b) => changeFieldKind(ffField(b), kd.value), 'Field type changed'); return; }
  const t = e.target.closest('[data-ff-set]');
  if (t) setForm((b) => writeFieldSet(ffField(b), t.dataset.ffSet, t.checked), 'Field changed');
});
// Several lines pasted into an option box: one option per line, one undo step; what was typed before keeps its own.
bindOptionPaste(blockPanel, (i, lines) => {
  if (!sel || !ffOpen()) return false;
  if (ffBefore) { commit(ffBefore, 'Field changed'); ffBefore = null; }
  // The panel keeps an option box being typed in (renderBlockPanel), so the box lets go first and the new options are drawn.
  blockPanel.querySelector('input[data-ff-opt]:focus')?.blur();
  setForm((b) => pasteOptions(ffField(b), i, lines), 'Options pasted');
  return true;
});
// Several pasted addresses are added at once as one undo step; the ones not known stay in the box.
function addSocialLink(field) {
  const { urls, left } = splitSocialLinks(field.value), keep = left.join(', ');
  const refill = () => { const f = blockPanel.querySelector('[data-soc-add]'); if (f) { f.value = keep; f.focus(); } };
  if (!urls.length) { socErr = 'URL not found'; renderBlockPanel(); refill(); return; }
  socView = left.length ? 'soc-add' : null;
  socErr = left.length ? `URL not found: ${left.length} left` : '';
  changeSocialList((l) => l.push(...urls.map((url) => ({ url }))), urls.length > 1 ? 'Social links added' : 'Social link added');
  if (left.length) refill();
}
blockPanel.addEventListener('click', (e) => {
  if (!sel) return;
  const set = e.target.closest('[data-soc-set]');
  // On a phone a row keeps its own value (T11.json, phone); None is kept as an empty value there.
  if (set) { const { socSet: k, v } = set.dataset; setSocial((b) => { if (bp === 'mobile') (b.socialMobile ||= {})[k] = v; else if (v) b[k] = v; else delete b[k]; }, `${k} ${v}`); return; }
  // Mode and the share switches (social-share.js) are the block's, the same on a phone; the profile list stays as it is.
  const mode = e.target.closest('[data-soc-mode]');
  if (mode) { const v = mode.dataset.socMode; setSocial((b) => { if (v === 'share') b.socialMode = 'share'; else delete b.socialMode; }, v === 'share' ? 'Mode Share this page' : 'Mode Profiles'); return; }
  const z = e.target.closest('[data-map-zoom]');
  if (z) { const d = Number(z.dataset.mapZoom); setMap((b) => { b.mapZoom = Math.max(0, Math.min(MAP_ZOOMS.length - 1, mapOf(b).zoom + d)); }, 'Map zoom'); return; }
  // Use <profile> under a post's address writes the profile as one undo step.
  const use = e.target.closest('[data-soc-use]');
  if (use) { const n = Number(use.dataset.socUse), v = use.dataset.v; socErr = ''; changeSocialList((l) => { l[n].url = v; delete l[n].aria; }, 'Social link set to profile'); return; }
  const a = e.target.closest('[data-social]');
  if (!a || e.target.closest('.bp-soc-grip')) return;
  const [act, arg] = a.dataset.social.split(':');
  if (act === 'open') { socView = `soc-row:${arg}`; socErr = ''; renderBlockPanel(); }
  else if (act === 'back') { socView = null; socErr = ''; renderBlockPanel(); }
  else if (act === 'add') { socView = 'soc-add'; socErr = ''; renderBlockPanel(); blockPanel.querySelector('[data-soc-add]')?.focus(); }
  else if (act === 'delete') showSocialConfirm(Number(arg));
});
// The post-not-profile note follows the Profile Link box as it is typed or pasted; a press on Use keeps the box focused.
blockPanel.addEventListener('input', (e) => {
  const f = e.target.closest?.('[data-soc-url]'), note = f && blockPanel.querySelector('[data-soc-note]');
  if (note) note.outerHTML = noteHtml(profileProblem(f.value), Number(f.dataset.socUrl));
});
blockPanel.addEventListener('mousedown', (e) => { if (e.target.closest('[data-soc-use]')) e.preventDefault(); });
// A one-line box drops line breaks, so a pasted list keeps them as commas for Enter to split on.
blockPanel.addEventListener('paste', (e) => {
  const f = e.target.closest?.('[data-soc-add]'), text = e.clipboardData?.getData('text/plain') || '';
  if (!f || !/[\r\n]/.test(text)) return;
  e.preventDefault();
  f.setRangeText(pastedLinks(text), f.selectionStart, f.selectionEnd, 'end');
});
blockPanel.addEventListener('keydown', (e) => {
  const f = e.target.closest?.('[data-soc-add]');
  if (!f) return;
  if (e.key === 'Enter') { e.preventDefault(); addSocialLink(f); }
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); socView = null; socErr = ''; renderBlockPanel(); }
});
// Map Zoom takes each key at once (88, CAP-T11ZOOMKEYS.json, 7 of 7 predicted): the text is cut to a whole ladder step,
// with no clamp, and the field shows that step again with the caret at the end; no number keeps the old step.
const zoomShown = () => { const z = mapOf(B(sel.sid, sel.bid)).zoom; return String(MAP_ZOOMS[z] ?? z); };
function commitZoomText(text) {
  const v = parseFloat(text);
  if (Number.isFinite(v) && Math.trunc(v) !== mapOf(B(sel.sid, sel.bid)).zoom) setMap((b) => { b.mapZoom = Math.trunc(v); }, 'Map zoom');
  const f = blockPanel.querySelector('[data-map-zoomfield]');
  if (!f) return;
  f.value = zoomShown();
  if (document.activeElement !== f) f.focus();
  f.setSelectionRange(f.value.length, f.value.length);
}
blockPanel.addEventListener('input', (e) => {
  const zf = e.target.closest('[data-map-zoomfield]');
  if (zf && sel) { commitZoomText(zf.value); return; }
  const t = e.target.closest('[data-soc-thick]');
  if (t) { const v = blockPanel.querySelector('[data-soc-thickfield]'); if (v) v.value = `${t.value}px`; blockEl(sel.bid)?.querySelector('.sqs-svg-icon--outer')?.style.setProperty('--si-thick', `${t.value}px`); }
});
blockPanel.addEventListener('change', (e) => {
  if (!sel) return;
  const t = e.target.closest('[data-soc-thick]');
  const tf = e.target.closest('[data-soc-thickfield]');
  if (t || tf) {
    // The field keeps the slider's range and a fraction, as the stroke field does (CAP-T6RANGE.json).
    const n = parseFloat((t || tf).value), v = Math.max(1, Math.min(5, n));
    if (Number.isFinite(n)) setSocial((b) => { if (bp === 'mobile') (b.socialMobile ||= {}).iconThick = v; else b.iconThick = v; }, `Thickness ${v}`); else renderBlockPanel();
    return;
  }
  // Show Names is one undo step; a phone keeps its own, off kept as an empty value there.
  const names = e.target.closest('[data-soc-names]');
  if (names) { const on = names.checked; setSocial((b) => { if (bp === 'mobile') (b.socialMobile ||= {}).showNames = on ? 'on' : ''; else if (on) b.showNames = true; else delete b.showNames; }, on ? 'Names shown' : 'Names hidden'); return; }
  const shareSw = e.target.closest('[data-soc-share]');
  if (shareSw) { const k = shareSw.dataset.socShare, on = shareSw.checked; setSocial((b) => { const off = new Set(b.shareOff || []); if (on) off.delete(k); else off.add(k); if (off.size) b.shareOff = [...off]; else delete b.shareOff; }, on ? 'Share button shown' : 'Share button hidden'); return; }
  const show = e.target.closest('[data-soc-show]');
  if (show) { const n = Number(show.dataset.socShow), on = show.checked; changeSocialList((l) => { if (on) delete l[n].hidden; else l[n].hidden = true; delete l[n].aria; }, 'Social icon shown or hidden'); return; }
  const url = e.target.closest('[data-soc-url]');
  if (url) {
    const n = Number(url.dataset.socUrl), v = socialUrl(url.value);
    if (!v) { socErr = 'URL not found'; renderBlockPanel(); return; }
    socErr = ''; changeSocialList((l) => { l[n].url = v; delete l[n].aria; }, 'Social link changed');
    return;
  }
  const m = e.target.closest('[data-map-set]');
  if (m) { const k = m.dataset.mapSet, on = m.checked; setMap((b) => { b[k] = on; }, `${k} ${on}`); return; }
  const zf = e.target.closest('[data-map-zoomfield]');
  if (zf) { if (zf.value !== zoomShown()) commitZoomText(zf.value); return; }
  const c = e.target.closest('input[data-content^="map"], input[data-content="formName"], input[data-content="button"], select[data-content="sendTo"], input[data-content="sendAddress"], input[data-content="sendEmail"]');
  if (c) { const k = c.dataset.content, v = c.value; keepContentFocus(c, () => setMap((b) => { if (v) b[k] = v; else delete b[k]; }, `${k} changed`)); }
});
// A content field whose change draws the panel again (Map's and Form's fields, Embed URL; ours, scout 9): Enter keeps the
// focus in the field, and a Tab goes on to the control it was going to in the panel drawn again, not to <body>.
// Edit Section's typed boxes the same (keepFocus).
let tabOut = null;
document.addEventListener('keydown', (e) => { if (e.key !== 'Tab') return; tabOut = { el: e.target, back: e.shiftKey }; setTimeout(() => { tabOut = null; }); }, true);
const TABBABLE = 'a[href], button, input, select, textarea, [tabindex]';
// The Edit panel draws nothing round a field that has the focus (renderBlockPanel keeps a field being typed in), so the
// field lets go of it first; else an Embed URL's Custom thumbnail stayed off for a YouTube link (video-check). keepFocus
// gives it back after the redraw.
const keepContentFocus = (c, redraw) => keepFocus(c, blockPanel, `[data-content="${c.dataset.content}"]`, () => { if (document.activeElement === c) c.blur(); redraw(); });
// A press on a switch or a choice in the panel ends the typing in another of its fields, as a press that moves the focus
// does. Safari leaves the focus where it was on a press (and a scripted click does too), and renderBlockPanel would then
// draw nothing round the field still focused: Custom thumbnail on never showed its Add an Image box (video-check).
blockPanel.addEventListener('change', (e) => {
  const a = document.activeElement;
  if (a !== e.target && /^(checkbox|radio)$/.test(e.target.type) && blockPanel.contains(a) && a.matches('input, textarea')) a.blur();
}, true);
function keepFocus(c, panel, q, redraw) {
  const held = document.activeElement === c, tab = tabOut?.el === c ? tabOut : null;
  redraw();
  const f = panel.querySelector(q);
  if (f === c && held && !tab && document.activeElement !== c) { c.focus(); return; } // not drawn again: the field keeps the focus it had
  if (!f || f === c || (!held && !tab)) return; // not drawn again, or the focus went elsewhere by a press
  if (!tab) { caretAtEnd(f); return; }
  const list = [...panel.querySelectorAll(TABBABLE)].filter((x) => x.tabIndex >= 0 && !x.disabled && x.getClientRects().length);
  const to = list[list.indexOf(f) + (tab.back ? -1 : 1)];
  if (!to) return; // past the panel's last control: the browser's own Tab goes on
  to.focus();
  setTimeout(() => { if (document.activeElement === document.body) to.focus(); });
}
let socConfirmRow = null;
function showSocialConfirm(n) {
  styleConfirmKind = null;
  socConfirmRow = n;
  askConfirm(styleConfirm, { title: 'Remove social link?', body: 'Removing a social link will remove it from all social link areas.', yes: 'Delete', social: true });
}

// A shape's Shape style, corners, Color and Stroke Color (parity/findings/SHAPESTYLES.json). Each
// change is one undo step; a drag on the map or the bars is one step when it ends.
const shapePop = document.createElement('div');
shapePop.id = 'shape-pop';
shapePop.hidden = true;
document.body.append(shapePop);
// The popup's role matches what it holds: options sit in a listbox, menu items in a menu, the rest in a named dialog.
function popRole(role, label) { shapePop.setAttribute('role', role); shapePop.setAttribute('aria-label', label); }
function closeShapePop() {
  if (shapeUi?.kind === 'mapstyle' || shapeUi?.kind === 'editmenu') shapeUi.opener?.setAttribute('aria-expanded', 'false');
  shapeUi = null;
  shapePop.hidden = true;
  blockPanel.querySelector('.bp-anchor')?.removeAttribute('aria-expanded');
  blockPanel.querySelector('.st-color.is-open')?.classList.remove('is-open');
}
const MAP_ORDER = [1, 2, 3, 5, 4, 6]; // Original, Grayscale, Satellite, Dark, Light, Blue
// An Appear pick plays the effect once on the Quote, in the editor (CAP-T12QUOTEAPPEAR3.json, CAP-T12QUOTEAPPEAR4.json, two
// reads each): the quote stays put about 290 ms after the press, takes the effect's start pose, holds to about 545 ms, then
// eases to rest in 0.8s on cubic-bezier(0.4, 0, 0.2, 1), opacity from 0. None and Site Default do not move it (poses: quote-appear.js).
function playAppear(bid, v) {
  const fig = blockEl(bid)?.querySelector('.sqs-quote-block-contents'), from = APPEAR_FROM[v];
  if (!fig || !from) return;
  const T = 290 + 255 + APPEAR_MS, at = 290 / T, go = 545 / T;
  fig.animate([
    { offset: 0, opacity: 1, transform: 'none' }, { offset: at, opacity: 1, transform: 'none' },
    { offset: at, opacity: 0, transform: from }, { offset: go, opacity: 0, transform: from, easing: APPEAR_EASE },
    { offset: 1, opacity: 1, transform: 'none' },
  ], { duration: T });
}
function setShape(change, label) {
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model);
  change(b);
  renderSectionDom(sel.sid);
  commit(before, label);
  renderBlockPanel();
}
const COLOR_RE = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/;
function colorParts(css) {
  const m = COLOR_RE.exec(css || '');
  if (m) return { rgb: [+m[1], +m[2], +m[3]], a: m[4] == null ? 1 : +m[4] };
  const hex = /^#[0-9a-f]{6}$/i.test(css || '') ? css : '#ffffff';
  return { rgb: [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16)), a: 1 };
}
const colorCss = ({ rgb, a }) => (a < 1 ? `rgba(${rgb.join(', ')}, ${a})` : `rgb(${rgb.join(', ')})`);
const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const rgbOf = (hex) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16));
function hslOf([r0, g0, b0]) {
  const r = r0 / 255, g = g0 / 255, bl = b0 / 255, max = Math.max(r, g, bl), min = Math.min(r, g, bl), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l * 100];
  const h = max === r ? ((g - bl) / d + 6) % 6 : max === g ? (bl - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, (d / (1 - Math.abs(2 * l - 1))) * 100, l * 100];
}
const rgbFromHsl = (h, s, l) => { const a = (s / 100) * Math.min(l / 100, 1 - l / 100), f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
// The block's own text colour: what a Drop Shadow with no colour of its own is drawn in (shadow-rows.js).
const blockInk = (b) => { const el = blockEl(b.id); return win.getComputedStyle(el.querySelector('.sqs-block') || el).color; };
// A shape's own section's theme color, as the page draws it (CAP-T6THEME.json).
function themeInk(b, which) {
  const probe = doc.createElement('i');
  probe.style.color = `var(--shape-theme-${which})`;
  blockEl(b.id).append(probe);
  const c = win.getComputedStyle(probe).color;
  probe.remove();
  return c;
}
const shapeColorOf = (b, key) => (key === 'shadowColor' ? designFor(b, bp).shadowColor || blockInk(b) : key === 'overlay' ? b.overlayColor || 'rgba(0, 0, 0, 0.5)' : key === 'color' ? (gradOn(b) ? b.gradient.stops[shapeUi?.stop || 0] ?? b.gradient.stops[0] : shapeFill(b, bp) || themeInk(b, 'fill')) : key === 'lightboxBg' ? formView(b, bp).lightboxBg : b.type === 'video' && designFor(b, bp)[key] === '' ? 'rgb(0, 0, 0)' : key === 'bgColor' ? designFor(b, bp).bgColor || 'rgb(255, 255, 255)' : designFor(b, bp).strokeColor || (b.type === 'video' ? 'rgb(255, 255, 255)' : b.type === 'shape' ? themeInk(b, 'stroke') : 'rgb(0, 0, 0)'));
// On a phone a color set means its own: one that flows down from desktop shows no Reset and no Opacity (CAP-T6RESET.json).
// A value that flows down shows Reset and Opacity on the phone too, until Reset says to follow (CAP-L6ROWS.json).
const phoneSet = (b, k, desk) => (bp !== 'mobile' ? !!desk : phoneOwn(b, k) || (!(b.designMobile && k in b.designMobile) && !!desk));
const strokeColorSet = (b) => phoneSet(b, 'strokeColor', b.design?.strokeColor);
// A shape's gradient (shape-gradient.js) is the desktop's: its Color popup then edits the chosen stop, the first one kept as b.color.
function gradOn(b) { return b.type === 'shape' && !!b.gradient && bp !== 'mobile'; }
function writeShapeColor(b, key, css) {
  if (key === 'color' && gradOn(b) && css) { const n = Math.min(shapeUi?.stop || 0, b.gradient.stops.length - 1), stops = [...b.gradient.stops]; stops[n] = css; b.gradient = { ...b.gradient, stops }; if (!n) b.color = css; return; }
  if (key === 'color' && bp !== 'mobile') { if (!css) delete b.gradient; if (css) b.color = css; else delete b.color; return; }
  if (key === 'overlay') { if (css) b.overlayColor = css; else delete b.overlayColor; return; }
  if (key === 'lightboxBg') { setFormView(b, bp, key, css); return; }
  const bag = designBag(bp), d = { ...(b[bag] || {}) };
  if (css) d[key] = css; else if (bag === 'designMobile' || b.type === 'video') d[key] = b.type === 'shape' ? FOLLOW_DESKTOP : ''; else delete d[key];
  if (css && key === 'bgColor') delete d.bgClear;
  if (!css && b.type === 'video' && bag !== 'designMobile') videoReset = b;
  if (Object.keys(d).length) b[bag] = d; else delete b[bag];
}
// Reset on a video's colour: the block keeps its paint and the swatch goes black, until the block is selected again, when
// the colour is as on a new fill or stroke, and a block with no fill still has none (CAP-T7COLOR6.json, CAP-T7COLOR9.json, CAP-T7COLOR10.json). A phone's stays (CAP-T7COLOR8.json).
let videoReset = null;
function settleVideoColors() {
  if (!videoReset || (sel && designOpen === sel.bid && sel.bid === videoReset.id)) return;
  const d = videoReset.design;
  videoReset = null;
  if (!d) return;
  for (const k of ['bgColor', 'strokeColor']) if (d[k] === '') delete d[k];
}
// The section panel's color rows: the divider stroke, or an Art color. Null writes the default back.
const secColorOf = (u) => { const s = S(u.sid); if (u.section.startsWith('grad:')) return gradStopColor(s.bgGradient?.stops[Number(u.section.slice(5))]); if (u.section === 'pattern') return gradStopColor(patternColorOf(s)); if (u.section === 'overlay') return overlayColorOf(s); if (u.section === 'divider') return s.dividerColor || 'rgb(0, 0, 0)'; return s.bgArt?.colors[Number(u.section.slice(4))] || '#000000'; };
function writeSecColor(u, css) {
  const s = S(u.sid);
  if (u.section.startsWith('grad:')) { writeGradStop(s, Number(u.section.slice(5)), css); return; }
  if (u.section === 'pattern') { writePatternColor(s, css && tiedCss(css)); return; }
  if (u.section === 'overlay') { writeOverlayColor(s, css); return; }
  if (u.section === 'divider') { if (css) s.dividerColor = css; else delete s.dividerColor; return; }
  const k = Number(u.section.slice(4)), colors = [...s.bgArt.colors];
  colors[k] = css || artDefaults(s.bgArt.name)[k] || '#000000';
  s.bgArt = { ...s.bgArt, colors };
}
const secColorSet = (u) => { const s = S(u.sid); if (u.section.startsWith('grad:') || u.section === 'pattern') return true; if (u.section === 'overlay') return !!s.bgOverlay; if (u.section === 'divider') return !!s.dividerColor; const k = Number(u.section.slice(4)); return s.bgArt?.colors[k] !== artDefaults(s.bgArt?.name)[k]; };
// A gradient stop (section-bg-gradient.js): a palette swatch, or a colour that is one, stays tied to the palette at its opacity.
function gradStopColor(css) {
  const r = stopRole(css), sw = r && textSwatches().find(([, k]) => k === r.role);
  return sw ? colorCss({ rgb: colorParts(sw[2]).rgb, a: r.a }) : css || '#000000';
}
// A colour that is a palette swatch, as its palette variable at its opacity; any other as it is.
const tiedCss = (css) => { const c = colorParts(css), sw = textSwatches().find(([, , rgb]) => toHex(colorParts(rgb).rgb) === toHex(c.rgb)); return sw ? roleCss(sw[1], c.a) : css; };
function writeGradStop(s, k, css) {
  if (!s.bgGradient) return;
  const stops = [...s.bgGradient.stops];
  stops[k] = !css ? defaultStop(k) : tiedCss(css);
  s.bgGradient = { ...s.bgGradient, stops };
}
function setSecColor(css) {
  const u = shapeUi, before = JSON.stringify(model);
  writeSecColor(u, css);
  renderSectionDom(u.sid);
  commit(before, `Section ${u.section} color ${css ? 'changed' : 'reset'}`);
  if (editSid) renderSectionPanel();
}
function renderSectionPop() {
  const u = shapeUi, P = sectionPanel.getBoundingClientRect(), c = colorParts(secColorOf(u));
  const custom = u.custom && (u.custom.hex === toHex(c.rgb) ? u.custom : { ...u.custom, ...hexToHsv(toHex(c.rgb)), hex: toHex(c.rgb) });
  if (custom) u.custom = custom;
  shapePop.className = 'is-color';
  popRole('dialog', 'Section color');
  const swatches = (u.section.startsWith('grad:') || u.section === 'pattern' ? textSwatches() : fmt.TEXT_COLORS).map(([, , rgb]) => toHex(colorParts(rgb).rgb).toUpperCase()); // a stop's are the palette now
  shapePop.innerHTML = shapeColorHtml({ swatches, rgb: c.rgb, a: c.a, hsl: hslOf(c.rgb), custom, set: secColorSet(u), opacity: secColorSet(u) });
  shapePop.hidden = false;
  const a = sectionPanel.querySelector(`[data-sp-color="${u.section}"]`)?.getBoundingClientRect(), h = shapePop.offsetHeight;
  shapePop.style.cssText = `left:${P.left - 311}px;top:${Math.max(60, Math.min((a ? a.top + a.height / 2 : P.top) - h / 2 - 12, innerHeight - h - 8))}px`;
}
// Drawn over in place: the focus stays where it is.
function paintAnchorPop(ox, oy) {
  for (const [k, v] of [['ox', ox], ['oy', oy]]) shapePop.querySelector(`[data-anchor="${k}"]`).value = anchorText(v);
  for (const r of shapePop.querySelectorAll('[data-anchor-at]')) { const on = r.dataset.anchorAt === `${ox},${oy}`; r.classList.toggle('is-on', on); r.setAttribute('aria-checked', String(on)); }
}
function renderShapePop() {
  if (shapeUi.section) { renderSectionPop(); return; }
  const b = B(sel.sid, sel.bid), P = blockPanel.getBoundingClientRect(), { kind } = shapeUi;
  blockPanel.querySelector('.bp-anchor')?.setAttribute('aria-expanded', String(kind === 'anchor'));
  shapePop.className = kind === 'editmenu' ? 'is-editmenu' : kind === 'fxmenu' ? 'is-fxmenu' : kind === 'appear' ? 'is-appear' : kind === 'accmenu' ? 'is-accmenu' : kind === 'ffmenu' ? 'is-ffmenu' : kind === 'animopts' || kind === 'imagesel' ? 'is-animopts' : kind === 'style' ? 'is-style' : kind === 'more' ? 'is-more' : kind === 'fxclip' ? 'is-more is-fxclip' : kind === 'mapstyle' ? 'is-mapstyle' : 'is-color';
  if (kind === 'anchor') {
    const { ox, oy } = designFor(b, bp), btn = blockPanel.querySelector('[data-shape-act="anchor"]')?.getBoundingClientRect();
    shapePop.className = 'is-anchor';
    popRole('dialog', 'Position');
    if (shapePop.querySelector('.an-anchor-head')) paintAnchorPop(ox, oy); else shapePop.innerHTML = anchorPopHtml(ox, oy);
    shapePop.hidden = false;
    // Its bottom on the button's bottom, 11 right of the panel, 311 left of it unless 11 stay free at the screen's edge (CAP-L6ANCHOR.json).
    shapePop.style.cssText = `left:${P.right + 311 > innerWidth - 11 ? P.left - 311 : P.right + 11}px;top:${Math.max(60, (btn?.bottom ?? P.bottom) - shapePop.offsetHeight)}px`;
    return;
  }
  if (kind === 'animopts') {
    const u = shapeUi, one = u.mode === 'row' ? ' animation' : ' animations', a = animRows()[anim.i];
    if (u.mode === 'stagger') { popRole('dialog', 'Apply to section'); shapePop.innerHTML = animStaggerHtml(); shapePop.style.cssText = `left:${u.rect.left - 54}px;top:${u.rect.top - 6}px`; }
    else if (u.mode === 'sel') { popRole('listbox', 'Animation options'); shapePop.innerHTML = animOptionsHtml(u.key, animOptionValue(a, u.key)); shapePop.style.cssText = `left:${u.rect.left - 9}px;top:${u.rect.top}px`; }
    else { popRole('listbox', `Copy or paste${one}`); shapePop.innerHTML = animClipMenuHtml(u.mode, !!animClip); shapePop.style.cssText = `left:${u.rect.left - 54}px;top:${u.rect.top - 6}px`; }
  } else if (kind === 'editmenu') {
    // Edit (IMAGEEDITOR.json). The two AI rows need an AI service behind them: not built.
    const icon = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, ai = '<em>AI</em>';
    popRole('menu', 'Edit');
    shapeUi.opener?.setAttribute('aria-expanded', 'true');
    shapePop.innerHTML = `<button type="button" role="menuitem" disabled data-unbuilt title="Needs an AI service">${icon('<path d="M4 20l1-4L16 5l3 3L8 19z"/>')}Edit with AI ${ai}</button><button type="button" role="menuitem" disabled data-unbuilt title="Needs an AI service">${icon('<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3"/>')}Reshoot ${ai}</button><button type="button" role="menuitem" data-image-edit>${icon('<rect x="4" y="5" width="16" height="14"/><path d="M4 16l5-5 4 4 3-3 4 4"/>')}Edit image</button>`;
    // The read offset from Edit, kept inside the window when the panel sits near its left edge (a phone, ours).
    shapePop.style.cssText = `left:${Math.max(8, shapeUi.rect.left - 315.5)}px;top:${shapeUi.rect.top + 40}px`;
  } else if (kind === 'fxmenu') {
    // Interaction (IMAGEEFFECT.json): a list over its row, the current one on the row with a check.
    const row = EFFECTS[b.effect.kind].groups.flatMap(([, rows]) => rows).find((r) => r[2] === shapeUi.key);
    popRole('listbox', row[1]);
    const cur = b.effect[shapeUi.key];
    shapePop.innerHTML = row[3].map((o) => `<button type="button" role="option" class="${o === cur ? 'is-cur' : ''}" aria-selected="${o === cur}" data-fx-opt="${o}">${o}${o === cur ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 12l4 4 8-9"/></svg>' : ''}</button>`).join('');
    shapePop.style.cssText = `left:${P.left + 11}px;top:${shapeUi.rect.top - 5}px`;
  } else if (kind === 'appear') {
    // What a pick does on the page is not read: it is kept on the block.
    const cur = b.appear || APPEAR[0];
    popRole('listbox', 'Appear');
    shapePop.innerHTML = APPEAR.map((o) => `<button type="button" role="option" class="${o === cur ? 'is-cur' : ''}" aria-selected="${o === cur}" data-appear-opt="${o}">${o}</button>`).join('');
    // Low in the window, the list moves up and its foot sits 11 above the window's (CAP-T12APPEARLOW.json: 700 tall, row at 623).
    const top = Math.max(8, Math.min(shapeUi.rect.top - 25, innerHeight - 11 - (APPEAR.length * 45 + 11))); // rows 45, padding 5 and 6
    shapePop.style.cssText = `left:${shapeUi.rect.left}px;top:${top}px;max-height:${innerHeight - top - 8}px;overflow:auto`; // a list taller than the window scrolls (not read)
  } else if (kind === 'imagesel') {
    // Blend Mode and Lightbox Theme (IMAGEDESIGN.json): a list over the button, 9px to its left.
    const video = shapeUi.key === 'vblend', blend = video || shapeUi.key === 'blend', list = blend ? BLEND_MODES : ['Light Overlay', 'Dark Overlay'];
    const on = video ? blockPanel.querySelector('[data-image-sel="vblend"]')?.dataset.cur || 'normal' : b.overlayBlend || 'normal';
    const cur = blend ? BLEND_MODES.find((m) => blendValue(m) === on) : b.lightboxTheme === 'light' ? 'Light Overlay' : 'Dark Overlay';
    popRole('listbox', blend ? 'Blend Mode' : 'Lightbox Theme');
    shapePop.innerHTML = list.map((o) => `<button type="button" role="option" class="${o === cur ? 'is-cur' : ''}" aria-selected="${o === cur}" data-image-opt="${o}">${o}</button>`).join('');
    shapePop.style.cssText = `left:${shapeUi.rect.left - 9}px;top:${shapeUi.rect.top}px;max-height:${video ? Math.min(220, innerHeight - shapeUi.rect.top - 8) : innerHeight - shapeUi.rect.top - 8}px;overflow:auto`;
  } else if (kind === 'ffmenu') {
    // An option's menu (followUp.menu): its right edge 4 left of the button, 40 below the button's top.
    popRole('menu', 'Option');
    shapePop.innerHTML = optionMenuHtml(ffField(b), Number(shapeUi.key.split(':')[1]), ffView.startsWith('ff-fu:'));
    shapePop.style.cssText = `right:${innerWidth - shapeUi.rect.left + 4}px;top:${shapeUi.rect.top + 40}px`;
  } else if (kind === 'accmenu') {
    const key = shapeUi.key, list = key === 'icon' ? [['plus', 'Plus'], ['arrow', 'Arrow']] : key === 'scrollStyle' ? [['heading', 'Heading'], ['paragraph', 'Paragraph']] : Object.entries(ACCORDION_STYLES).filter(([k]) => key === 'titleStyle' || k[0] === 'p');
    const cur = key === 'icon' ? b.icon || 'plus' : b[key] || { titleStyle: 'h4', scrollStyle: 'heading' }[key] || 'p2', at = list.findIndex(([k]) => k === cur);
    const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${d}</svg>`;
    const glyph = { plus: '<path d="M4 12h16M12 4v16"/>', arrow: '<path d="M6 9l6 6 6-6"/>' };
    popRole('listbox', { icon: 'Icon', scrollStyle: 'Scroll style', titleStyle: 'Title style' }[key] || 'Text style');
    shapePop.innerHTML = list.map(([k, l]) => `<button type="button" role="option" class="${k === cur ? 'is-cur' : ''}" data-acc-opt="${k}" aria-selected="${k === cur}">${key === 'icon' ? `<i>${icon(glyph[k])}</i>` : ''}<span>${l}</span>${k === cur ? icon('<path d="M5 12l5 5 9-10"/>') : ''}</button>`).join('');
    shapePop.style.cssText = `left:${shapeUi.rect.left}px;top:${Math.max(60, shapeUi.rect.top - at * 45)}px`;
  } else if (kind === 'fxclip') {
    // Copy effect and Paste effect, under the head's button, its right edge on the button's.
    popRole('menu', 'Image Effect');
    shapePop.innerHTML = effectClipMenuHtml(!!b.effect);
    shapePop.style.cssText = `left:${shapeUi.rect.right - 144}px;top:${shapeUi.rect.bottom + 4}px`;
  } else if (kind === 'more') {
    popRole('listbox', 'Transforms');
    shapePop.innerHTML = `<button type="button" role="option" data-more="copy">Copy transforms</button><button type="button" role="option" data-more="paste"${transformClip ? '' : ' disabled'}>Paste transforms</button>`;
    const r = blockPanel.querySelector('.bp-more').getBoundingClientRect();
    shapePop.style.cssText = `left:${r.left - 54}px;top:${r.top - 6}px`;
  } else if (kind === 'mapstyle') {
    // The chosen row sits over the picker (T11.json): rows of 88 and 6px above the first.
    const opener = blockPanel.querySelector('.bp-map-style');
    const cur = mapOf(b).style, at = [...MAP_ORDER].indexOf(cur), r = opener.getBoundingClientRect();
    shapeUi.opener = opener;
    opener.setAttribute('aria-expanded', 'true');
    popRole('listbox', 'Map style');
    shapePop.innerHTML = mapStylesHtml(cur);
    shapePop.style.cssText = `left:${r.left}px;top:${Math.max(60, r.top - at * 88 - 6)}px`;
  } else if (kind === 'style') {
    popRole('dialog', 'Shape style');
    shapePop.innerHTML = shapePickerHtml(b.shape);
    const top = Math.max(60, P.top - 85);
    shapePop.style.cssText = `left:${P.left + 22}px;top:${top}px;max-height:${innerHeight - top - 8}px`;
  } else {
    const c = colorParts(shapeColorOf(b, kind));
    const custom = shapeUi.custom && (shapeUi.custom.hex === toHex(c.rgb) ? shapeUi.custom : { ...shapeUi.custom, ...hexToHsv(toHex(c.rgb)), hex: toHex(c.rgb) });
    if (custom) shapeUi.custom = custom;
    popRole('dialog', { bgColor: 'Background color', strokeColor: 'Stroke color', shadowColor: 'Shadow color', overlay: 'Overlay color', lightboxBg: 'Lightbox background color' }[kind] || 'Color');
    const video = b.type === 'video' && (kind === 'bgColor' || kind === 'strokeColor'), unset = video && designFor(b, bp)[kind] === '';
    shapePop.innerHTML = shapeColorHtml({ swatches: fmt.TEXT_COLORS.map(([, , rgb]) => toHex(colorParts(rgb).rgb).toUpperCase()), rgb: c.rgb, a: c.a, hsl: hslOf(c.rgb), custom, unset, recent: true, gradient: kind === 'color' && b.type === 'shape' && bp !== 'mobile' ? { g: b.gradient, stop: shapeUi.stop || 0 } : null, tabs: video && kind === 'bgColor', set: video ? !unset : kind === 'overlay' ? !!b.overlayColor : kind === 'color' ? phoneSet(b, 'color', b.color) : kind === 'lightboxBg' ? !!b.lightboxBg : kind === 'bgColor' ? !!designFor(b, bp).bgColor : kind === 'shadowColor' ? phoneSet(b, 'shadowColor', b.design?.shadowColor) : b.type === 'shape' ? strokeColorSet(b) : true, opacity: video ? kind === 'bgColor' : !(kind === 'strokeColor' && b.type === 'shape') || strokeColorSet(b) });
    const anchor = blockPanel.querySelector(`[data-shape-act="${kind}"]`)?.getBoundingClientRect();
    if (video) blockPanel.querySelector(`[data-shape-act="${kind}"]`)?.closest('.st-color')?.classList.add('is-open'); // framed while they're open (CAP-T7COLOR.json)
    shapePop.hidden = false;
    const h = shapePop.offsetHeight;
    // 11 right of the panel, 311 left of it unless 11 stay free at the screen's edge (CAP-T6PLACE.json, CAP-L6ROWS.json). It opens with its bottom 5.5 under the swatch's, and then grows around its middle (CAP-T6RANGE.json, CAP-L6ROWS.json).
    // A video's opens level with the swatch's bottom, and Reset holds its bottom, 39 lower out of the Custom view (CAP-T7COLOR.json, CAP-T7COLOR3.json, CAP-T7COLOR6.json).
    if (shapeUi.holdBottom != null) { shapeUi.mid = shapeUi.holdBottom - h / 2; shapeUi.holdBottom = null; }
    shapeUi.mid ??= (anchor?.bottom ?? P.top + h) + (video ? 0 : 5.5) - h / 2;
    shapePop.style.cssText = `left:${P.right + 311 > innerWidth - 11 ? P.left - 311 : P.right + 11}px;top:${Math.max(60, Math.min(shapeUi.mid - h / 2, innerHeight - h - 8))}px`;
  }
  shapePop.hidden = false;
}
blockPanel.addEventListener('click', (e) => {
  const a = e.target.closest('[data-shape-act]');
  if (!a || !sel) return;
  const act = a.dataset.shapeAct;
  // Individual writes nothing until a field does; Uniform back does, and on a phone that is the phone's own (CAP-L6CORNER.json).
  if (act === 'uniform') { const shown = shownCorners(B(sel.sid, sel.bid)); cornerFour = null; if (shown) setShape((b) => writeCorner(b, null, shown[0]), 'Uniform corners'); return; }
  if (act === 'individual') { cornerFour = `${sel.bid}:${bp}`; renderBlockPanel(); return; }
  if (shapeUi?.kind === act) { closeShapePop(); return; }
  shapeUi = { kind: act, bid: sel.bid, custom: null };
  renderShapePop();
  if (act === 'anchor') shapePop.querySelector('[data-anchor="ox"]').focus();
});
blockPanel.addEventListener('click', (e) => {
  const m = e.target.closest('[data-ff-menu]');
  if (!m || !sel) return;
  if (shapeUi?.kind === 'ffmenu' && shapeUi.key === m.dataset.ffMenu) { closeShapePop(); return; }
  shapeUi = { kind: 'ffmenu', key: m.dataset.ffMenu, bid: sel.bid, custom: null, rect: m.getBoundingClientRect(), opener: m };
  renderShapePop();
});
shapePop.addEventListener('click', (e) => {
  const fp = e.target.closest('[data-ff-pop]');
  if (fp) {
    const i = Number(shapeUi.key.split(':')[1]), [, n] = ffView.split(':');
    closeShapePop();
    if (fp.dataset.ffPop === 'follow') { ffReturn = ffView; showFf(`ff-fuadd:${n}:${i}`); }
    else { const act = fp.dataset.ffPop; let at; setForm((b) => { at = optionMenuAct(ffField(b), i, act); }, OPTION_MENU_LABELS[act], act === 'delete'); if (at >= 0) blockPanel.querySelector(`[data-ff-opt="${at}"]`)?.focus(); }
    return;
  }
  if (shapeUi?.section) {
    if (e.target.closest('[data-color-custom]')) { const hex = toHex(colorParts(secColorOf(shapeUi)).rgb); shapeUi.custom = { ...hexToHsv(hex), hex, format: 'rgb' }; renderShapePop(); return; }
    if (e.target.closest('[data-color-reset]')) { setSecColor(null); renderShapePop(); }
    return;
  }
  if (!sel || !shapeUi) return;
  if (e.target.closest('[data-image-edit]')) {
    const { sid, bid } = sel, b = B(sid, bid), opener = blockPanel.querySelector('[data-image-act="edit"]');
    closeShapePop();
    // Fit to block in Crop takes the block's own shape as it is drawn on the canvas.
    const r = blockEl(bid)?.getBoundingClientRect(), blockAspect = r?.width && r.height ? r.width / r.height : null;
    openImageEditor({ src: b.src, opener, blockAspect, focal: b.focal, vars: resolveSiteStyles(model.siteStyles).vars, onFail: (why) => { const t = why === 'save' ? 'The edited picture could not be saved. The block keeps its picture.' : 'The picture could not be opened.'; note(t); blockPanel.querySelector('.bp-ie-err')?.remove(); opener?.closest('.bp-pic')?.insertAdjacentHTML('afterend', `<p class="bp-au-err bp-ie-err" role="alert">${escapeHtml(t)}</p>`); }, onSave: async ({ src, aspect, rename }) => { const tint = await tintOfUrl(src); if (sel?.bid === bid) setShape((x) => { x.src = src; x.aspect = aspect; if (rename && x.filename) x.filename = rename(x.filename); keepTint(x, 'tint', tint); }, `image edit on ${bid}`); } });
    return;
  }
  const fxc = e.target.closest('[data-fx-clip]');
  if (fxc) {
    closeShapePop();
    if (fxc.dataset.fxClip === 'copy') copyEffect(B(sel.sid, sel.bid).effect);
    else { const fx = pastedEffect(); if (fx) setEffect((b) => { b.effect = fx; }, 'Paste effect'); }
    return;
  }
  const fxo = e.target.closest('[data-fx-opt]');
  if (fxo) {
    const { key } = shapeUi, v = fxo.dataset.fxOpt;
    closeShapePop();
    if (B(sel.sid, sel.bid).effect[key] !== v) setEffect((b) => { b.effect[key] = v; }, `image effect ${key} ${v}`);
    return;
  }
  const apo = e.target.closest('[data-appear-opt]');
  if (apo) {
    const v = apo.dataset.appearOpt;
    closeShapePop();
    // Site Default picked is shown as a value, and the row keeps the focus (CAP-T12FILL-A.json, -B).
    if ((B(sel.sid, sel.bid).appear || APPEAR[0]) !== v) { setShape((b) => { b.appear = v; }, `appear ${v}`); playAppear(sel.bid, v); }
    blockPanel.querySelector('[data-appear]')?.focus();
    return;
  }
  const io = e.target.closest('[data-image-opt]');
  if (io) {
    const { key } = shapeUi, v = io.dataset.imageOpt;
    closeShapePop();
    if (key === 'vblend') { setDesign('blend', v === 'Normal' ? null : blendValue(v)); blockPanel.querySelector('[data-image-sel="vblend"]')?.focus(); return; }
    setShape((b) => {
      if (key === 'blend') { if (v === 'Normal') delete b.overlayBlend; else b.overlayBlend = blendValue(v); }
      else if (v === 'Light Overlay') b.lightboxTheme = 'light'; else delete b.lightboxTheme;
    }, `${key} ${v}`);
    return;
  }
  const accOpt = e.target.closest('[data-acc-opt]');
  if (accOpt) {
    const { key } = shapeUi, v = accOpt.dataset.accOpt;
    closeShapePop();
    (key === 'scrollStyle' ? setScrolling : setAccordion)((b) => { const def = { icon: 'plus', titleStyle: 'h4', descStyle: 'p2', scrollStyle: 'heading' }[key]; if (v === def) delete b[key]; else b[key] = v; }, `${key} ${v}`);
    return;
  }
  const ao = e.target.closest('[data-an-opt]');
  if (ao) { const k = shapeUi.key; closeShapePop(); animSet(k, ao.dataset.anOpt); return; }
  const ac = e.target.closest('[data-an-clip]');
  if (ac) {
    const u = shapeUi;
    // Apply to section asks for its Stagger in the same box first.
    if (ac.dataset.anClip === 'section') { shapeUi = { ...u, mode: 'stagger' }; renderShapePop(); shapePop.querySelector('[data-an-stagger]')?.focus(); return; }
    const step = staggerOf(shapePop.querySelector('[data-an-stagger]')?.value);
    closeShapePop();
    if (ac.dataset.anClip === 'section-go') { animToSection(u.i, step); return; }
    if (ac.dataset.anClip === 'copy') { const rows = animRows(); animClip = JSON.parse(JSON.stringify(u.mode === 'row' ? [rows[u.i]] : rows)); transformClip = null; designClip = null; renderBlockPanel(); return; }
    if (ac.dataset.anClip === 'duplicate') { animEdit('Duplicate animation', (l) => { if (l[u.i]) l.splice(u.i + 1, 0, JSON.parse(JSON.stringify(l[u.i]))); }); return; }
    // Paste on the list adds the copied rows; on a row it takes that row's place.
    const clip = JSON.parse(JSON.stringify(animClip));
    animEdit('Paste animation', (l) => { if (u.mode === 'row') l.splice(u.i, 1, ...clip); else l.push(...clip); });
    return;
  }
  const mp = e.target.closest('[data-map-pick]');
  if (mp) { const v = Number(mp.dataset.mapPick); closeShapePop(); setMap((b) => { b.mapStyle = v; }, `Map style ${v}`); return; }
  const more = e.target.closest('[data-more]');
  if (more) { closeShapePop(); if (more.dataset.more === 'copy') copyTransforms(); else if (transformClip) setShape(() => pasteTransforms(sel.sid, [sel.bid]), 'Paste transforms'); return; }
  const pick = e.target.closest('[data-shape-pick]');
  if (pick) { const id = pick.dataset.shapePick; closeShapePop(); setShape((b) => { if (id === 'rectangle') delete b.shape; else b.shape = id; }, `Shape ${id}`); return; }
  const key = shapeUi.kind;
  if (e.target.closest('[data-color-custom]')) { const b = B(sel.sid, sel.bid), c = colorParts(shapeColorOf(b, key)), hex = toHex(c.rgb); shapeUi.custom = { ...hexToHsv(hex), hex, format: b.type === 'video' && designFor(b, bp)[key] === '' ? 'hex' : 'rgb' }; renderShapePop(); return; }
  // A Recent swatch or the eyedropper (ours): the colour as a typed Hex gives it, one undo step; a cancelled pick changes nothing.
  const recent = e.target.closest('[data-recent-color]');
  if (recent) { pickedShapeColor(recent.dataset.recentColor); return; }
  if (e.target.closest('[data-recent-eye]')) { const ui = shapeUi, bid = sel.bid; pickScreenColor().then((rgb) => { if (rgb && shapeUi === ui && sel?.bid === bid) pickedShapeColor(toHex(rgb)); }); return; }
  if (e.target.closest('[data-color-reset]')) { if (B(sel.sid, sel.bid).type === 'video') { shapeUi.holdBottom = shapePop.getBoundingClientRect().bottom + (shapeUi.custom ? 39 : 0); shapeUi.custom = null; } setShape((b) => writeShapeColor(b, key, null), `${key} reset`); renderShapePop(); }
});
// The Gradient part of a shape's Color popup: each change one undo step; picking a stop changes nothing.
const setGradient = (change, label) => { setShape((b) => { b.gradient = { ...b.gradient, ...change(b.gradient) }; }, label); renderShapePop(); };
// Stops added, removed or moved (shape-gradient-stops.js): the first stays b.color; i is the chosen stop after.
const setStops = (g, label, i) => { if (i !== (shapeUi.stop || 0)) { shapeUi.stop = i; shapeUi.custom = null; } setShape((b) => { b.gradient = g; b.color = g.stops[0]; }, label); renderShapePop(); };
let gradDragged = false; // a stop let go after a drag: its click picks nothing more
shapePop.addEventListener('click', (e) => {
  if (!sel || shapeUi?.kind !== 'color') return;
  const b = B(sel.sid, sel.bid), t = e.target.closest('[data-grad-tab],[data-grad-stop],[data-grad-type],[data-grad-dial],[data-grad-add],[data-grad-remove]');
  if (!t || b.type !== 'shape') return;
  if (t.dataset.gradTab === 'solid') { shapeUi.stop = 0; if (b.gradient) { setShape((x) => { x.color = x.gradient.stops[0]; delete x.gradient; }, 'Color solid'); renderShapePop(); } return; }
  if (t.dataset.gradTab === 'gradient') { shapeUi.stop = 0; if (!b.gradient) { const now = shapeColorOf(b, 'color'); setShape((x) => { x.gradient = newGradient(now); x.color = now; }, 'Color gradient'); renderShapePop(); } return; }
  if (!b.gradient) return;
  if (t.dataset.gradAdd != null) { setStops(addStop(b.gradient), 'Gradient stop added', 1); return; }
  if (t.dataset.gradRemove != null) { const n = Math.min(shapeUi.stop || 0, b.gradient.stops.length - 1); setStops(removeStop(b.gradient, n), 'Gradient stop removed', Math.max(0, n - 1)); return; }
  if (t.dataset.gradStop && gradDragged) { gradDragged = false; return; }
  if (t.dataset.gradStop) { shapeUi.stop = Number(t.dataset.gradStop); shapeUi.custom = null; renderShapePop(); return; }
  if (t.dataset.gradType) { if ((b.gradient.type || 'linear') !== t.dataset.gradType) setGradient(() => ({ type: t.dataset.gradType }), `Gradient ${t.dataset.gradType}`); return; }
  const angle = dialAngle(t.getBoundingClientRect(), e.clientX, e.clientY);
  if (angle !== b.gradient.angle) setGradient(() => ({ angle }), 'Gradient angle');
  shapePop.querySelector('[data-grad-dial]')?.focus();
});
shapePop.addEventListener('change', (e) => {
  if (!sel || !e.target.matches('[data-grad-angle]')) return;
  const b = B(sel.sid, sel.bid), angle = gradAngle(e.target.value);
  if (!b.gradient || angle == null || angle === b.gradient.angle) { e.target.value = b.gradient?.angle ?? ''; return; } // words or no change: the box shows the angle again
  setGradient(() => ({ angle }), 'Gradient angle');
});
shapePop.addEventListener('keydown', (e) => {
  if (!sel || !e.target.matches('[data-grad-dial]') || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  const b = B(sel.sid, sel.bid), step = (e.shiftKey ? 15 : 1) * (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1);
  if (b.gradient) setGradient((g) => ({ angle: gradAngle(g.angle + step) }), 'Gradient angle');
  shapePop.querySelector('[data-grad-dial]')?.focus();
});
// A stop's place: typed in Place, ArrowLeft and ArrowRight on the stop (1, Shift 10), or dragged along the bar, one undo
// step when let go; past another stop it swaps with it.
shapePop.addEventListener('change', (e) => {
  if (!sel || shapeUi?.kind !== 'color' || !e.target.matches('[data-grad-place]')) return;
  const b = B(sel.sid, sel.bid), n = shapeUi.stop || 0, m = b.gradient && moveStopAt(b.gradient, n, e.target.value.trim());
  if (m) setStops(m.g, 'Gradient stop place', m.i); else e.target.value = b.gradient ? stopsOf(b.gradient)[Math.min(n, b.gradient.stops.length - 1)].at : '';
});
shapePop.addEventListener('keydown', (e) => {
  if (!sel || shapeUi?.kind !== 'color' || !e.target.matches('[data-grad-stop]') || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault();
  const b = B(sel.sid, sel.bid), n = Number(e.target.dataset.gradStop), at = b.gradient && stopsOf(b.gradient)[n]?.at;
  const m = at != null && moveStopAt(b.gradient, n, at + (e.shiftKey ? 10 : 1) * (e.key === 'ArrowLeft' ? -1 : 1));
  if (m) setStops(m.g, 'Gradient stop place', m.i);
  shapePop.querySelector(`[data-grad-stop="${shapeUi?.stop || 0}"]`)?.focus();
});
shapePop.addEventListener('pointerdown', (e) => {
  gradDragged = false;
  const pin = e.target.closest('[data-grad-stop]'), b = pin && sel && shapeUi?.kind === 'color' && B(sel.sid, sel.bid);
  if (!b?.gradient || e.button) return;
  const n = Number(pin.dataset.gradStop), q = pin.parentElement.getBoundingClientRect(), x0 = e.clientX;
  let at = null;
  const move = (ev) => {
    if (!gradDragged && Math.abs(ev.clientX - x0) < 3) return;
    gradDragged = true; at = Math.round(Math.min(100, Math.max(0, ((ev.clientX - q.left) / q.width) * 100))); pin.style.left = `${at}%`;
  };
  const up = (ev) => {
    pin.removeEventListener('pointermove', move); pin.removeEventListener('pointerup', up); pin.removeEventListener('pointercancel', up);
    if (pin.hasPointerCapture(e.pointerId)) pin.releasePointerCapture(e.pointerId);
    const g = sel && B(sel.sid, sel.bid).gradient, m = ev.type === 'pointerup' && at != null && g && moveStopAt(g, n, at);
    if (m) setStops(m.g, 'Gradient stop moved', m.i); else if (gradDragged) renderShapePop();
  };
  pin.setPointerCapture(e.pointerId);
  pin.addEventListener('pointermove', move);
  pin.addEventListener('pointerup', up);
  pin.addEventListener('pointercancel', up);
});
function pickedShapeColor(hex) {
  const key = shapeUi.kind, rgb = rgbOf(hex), a = colorParts(shapeColorOf(B(sel.sid, sel.bid), key)).a;
  addRecentColor(hex);
  if (shapeUi.custom) shapeUi.custom = { ...shapeUi.custom, ...hexToHsv(toHex(rgb)), hex: toHex(rgb) };
  setShape((b) => writeShapeColor(b, key, colorCss({ rgb, a })), `${key} changed`);
  renderShapePop();
}
// Anchor (CAP-L6ANCHOR.json): a place writes both, a field its own; a phone keeps what it sets, a default on desktop is no value at all.
function setAnchor(values, label) {
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model), bag = designBag(bp);
  designChange(b, Object.keys(values), () => {
    const d = { ...(b[bag] || {}) };
    if (bag === 'designMobile') { const { ox, oy } = designFor(b, bp); Object.assign(d, { ox, oy }); } // one axis set on a phone holds the other too
    for (const [k, v] of Object.entries(values)) { if (bag === 'design' && v === DESIGN_DEFAULTS[k]) delete d[k]; else d[k] = v; }
    if (Object.keys(d).length) b[bag] = d; else delete b[bag];
  });
  commit(before, label);
  renderBlockPanel();
}
shapePop.addEventListener('click', (e) => {
  const at = e.target.closest('[data-anchor-at]');
  if (!at) return;
  const [ox, oy] = at.dataset.anchorAt.split(',').map(Number);
  setAnchor({ ox, oy }, `Anchor ${at.textContent}`);
});
shapePop.addEventListener('change', (e) => {
  const f = e.target.closest('[data-anchor]');
  if (!f) return;
  e.stopImmediatePropagation();
  const k = f.dataset.anchor, v = parseFloat(f.value.replace(/,/g, ''));
  if (!Number.isFinite(v)) { f.value = anchorText(designFor(B(sel.sid, sel.bid), bp)[k]); return; } // words or nothing: the field goes back
  setAnchor({ [k]: v }, `Anchor ${k}`);
});
// A drag on the field's edge, 0.4 per pixel, one undo step when let go (CAP-L6ROWS.json).
shapePop.addEventListener('pointerdown', (e) => {
  const hit = e.target.closest('.sc-hit');
  if (!hit || shapeUi?.kind !== 'anchor') return;
  e.preventDefault();
  const input = hit.closest('.sc-box').querySelector('input'), k = input.dataset.anchor, x0 = e.clientX, start = parseFloat(input.value.replace(/,/g, '')), before = JSON.stringify(model), b = B(sel.sid, sel.bid), bag = designBag(bp);
  const had = b[bag] ? JSON.parse(JSON.stringify(b[bag])) : null;
  let moved = false;
  const move = (ev) => {
    const dx = ev.clientX - x0;
    if (!moved && !dx) return;
    moved = true;
    const v = Math.round((start + dx * 0.4) * 10) / 10;
    input.value = anchorText(v);
    const { ox, oy } = designFor(b, bp);
    b[bag] = { ...(b[bag] || {}), ...(bag === 'designMobile' ? { ox, oy } : {}), [k]: v };
    renderSectionDom(sel.sid);
  };
  const stop = () => { for (const [t, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) removeEventListener(t, f); removeEventListener('keydown', esc, true); };
  // Escape ends the drag where it began: the anchor goes back and no undo step is made; the popup's own Escape then closes it.
  const esc = (ev) => {
    if (ev.key !== 'Escape') return;
    stop();
    if (!moved) return;
    if (had) b[bag] = had; else delete b[bag];
    input.value = anchorText(start);
    renderSectionDom(sel.sid);
  };
  const up = () => {
    stop();
    if (!moved) return;
    if (bag === 'design' && b.design[k] === DESIGN_DEFAULTS[k]) { delete b.design[k]; if (!Object.keys(b.design).length) delete b.design; }
    commit(before, `Anchor ${k}`);
    renderBlockPanel();
    caretAtEnd(input.isConnected ? input : shapePop.querySelector(`input[data-anchor="${k}"]`));
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  addEventListener('keydown', esc, true);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shapeUi?.kind === 'anchor') { e.preventDefault(); e.stopPropagation(); closeShapePop(); } }, true); // the focus may be nowhere after a press or a drag: the block stays selected
shapePop.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !e.target.matches('[data-anchor]')) return; e.target.blur(); e.target.focus(); });
shapePop.addEventListener('change', (e) => {
  if (!shapeUi || (!sel && !shapeUi.section)) return;
  const key = shapeUi.kind, t = e.target, c = colorParts(shapeUi.section ? secColorOf(shapeUi) : shapeColorOf(B(sel.sid, sel.bid), key));
  const write = (next) => { if (shapeUi.section) setSecColor(colorCss(next)); else setShape((b) => writeShapeColor(b, key, colorCss(next)), `${key} changed`); renderShapePop(); };
  if (t.matches('[data-color-pick]')) { const v = t.dataset.colorPick; write(v.startsWith('#') ? { rgb: rgbOf(v), a: key === 'overlay' ? c.a : 1 } : colorParts(v)); return; }
  if (t.matches('[data-color-alpha]')) { write({ rgb: c.rgb, a: Number(t.value) / 100 }); return; }
  if (t.matches('[data-color-format]')) { shapeUi.custom.format = t.value; renderShapePop(); return; }
  if (t.matches('[data-color-field]')) {
    // A bad entry redraws the popup, so the field shows the current color again; numbers clamp to their range.
    const f = t.dataset.colorField, n = parseFloat(t.value), clamp = (hi) => Math.max(0, Math.min(hi, n));
    const pick = (next) => { if (!shapeUi.section) addRecentColor(toHex(next.rgb)); write(next); }; // a block's typed colour is kept as recent
    if (f === 'Hex') { const v = t.value.trim(), rgb = /^#?[0-9a-f]{6}$/i.test(v) ? rgbOf(`#${v.replace('#', '')}`) : namedColor(v); if (rgb) pick({ rgb, a: c.a }); else renderShapePop(); return; }
    if (!Number.isFinite(n)) { renderShapePop(); return; }
    if (f === 'Alpha') { write({ rgb: c.rgb, a: clamp(100) / 100 }); return; }
    if (['Red', 'Green', 'Blue'].includes(f)) { const rgb = [...c.rgb]; rgb[['Red', 'Green', 'Blue'].indexOf(f)] = Math.round(clamp(255)); pick({ rgb, a: c.a }); return; }
    const i = ['Hue', 'Saturation', 'Lightness'].indexOf(f), hsl = hslOf(c.rgb);
    if (i < 0) { renderShapePop(); return; }
    hsl[i] = clamp(i ? 100 : 360);
    pick({ rgb: rgbFromHsl(hsl[0], hsl[1], hsl[2]).map((v) => Math.max(0, Math.min(255, v))), a: c.a });
  }
});
// The format menu's list, below it and over the popup's edge (CAP-T6CUSTOM.json). The select stays as its value.
const closeFormatList = () => { shapePop.querySelector('.sh-fmtlist')?.remove(); shapePop.querySelector('[data-color-format].is-open')?.classList.remove('is-open'); };
shapePop.addEventListener('mousedown', (e) => {
  const opt = e.target.closest('[data-fmt-opt]');
  if (opt) {
    e.preventDefault();
    const s = shapePop.querySelector('[data-color-format]');
    s.value = opt.dataset.fmtOpt;
    closeFormatList();
    s.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  const s = e.target.closest('[data-color-format]');
  const was = !!shapePop.querySelector('.sh-fmtlist');
  closeFormatList();
  if (!s) return;
  e.preventDefault();
  if (was) return;
  const r = s.getBoundingClientRect();
  s.classList.add('is-open');
  shapePop.insertAdjacentHTML('beforeend', `<div class="sh-fmtlist" role="listbox" style="left:${r.left - 3}px;top:${r.bottom + 6}px">${[...s.options].map((o) => `<button type="button" role="option" data-fmt-opt="${o.value}" aria-selected="${o.selected}"${o.selected ? ' class="is-cur"' : ''}>${o.textContent}</button>`).join('')}</div>`);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shapePop.querySelector('.sh-fmtlist')) { e.stopPropagation(); closeFormatList(); } }, true);
shapePop.addEventListener('pointerdown', (e) => {
  if (shapeUi?.section && shapeUi.custom) {
    const map = e.target.closest('.sh-map'), hue = e.target.closest('.sh-hue'), area = map || hue;
    if (!area) return;
    e.preventDefault();
    const u = shapeUi, before = JSON.stringify(model), k0 = { ...u.custom }, r = area.getBoundingClientRect();
    const step = (ev) => {
      const x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)), k = u.custom;
      if (map) { k.s = x; k.v = 1 - y; } else k.h = Math.max(0, Math.min(1, (ev.clientX - r.left - 11) / (r.width - 22))) * 360;
      k.hex = hsvToHex(k);
      writeSecColor(u, colorCss({ rgb: rgbOf(k.hex), a: colorParts(secColorOf(u)).a }));
      renderSectionDom(u.sid);
      renderShapePop();
    };
    const up = (m) => {
      removeEventListener('pointermove', step); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', esc, true);
      if (m.type !== 'pointerup') { model = JSON.parse(before); u.custom = { ...k0 }; renderSectionDom(u.sid); if (shapeUi === u) renderShapePop(); } // a cancelled or escaped drag puts the color back, no undo step
      else commit(before, 'Section color changed');
      if (editSid) renderSectionPanel();
    };
    // Escape ends the drag as a cancel does, before the popup's own Escape closes it.
    const esc = (ev) => { if (ev.key === 'Escape') up(ev); };
    addEventListener('pointermove', step); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', esc, true); step(e);
    return;
  }
  if (!sel || !shapeUi?.custom) return;
  const map = e.target.closest('.sh-map'), hue = e.target.closest('.sh-hue'), area = map || hue;
  if (!area) return;
  e.preventDefault();
  const ui = shapeUi, key = ui.kind, sid = sel.sid, before = JSON.stringify(model), k0 = { ...ui.custom }, r = area.getBoundingClientRect();
  const step = (ev) => {
    const x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)), u = shapeUi.custom;
    if (map) { u.s = x; u.v = 1 - y; } else u.h = Math.max(0, Math.min(1, (ev.clientX - r.left - 11) / (r.width - 22))) * 360;
    const hex = hsvToHex(u), b = B(sel.sid, sel.bid);
    u.hex = hex;
    writeShapeColor(b, key, colorCss({ rgb: rgbOf(hex), a: colorParts(shapeColorOf(b, key)).a }));
    renderSectionDom(sel.sid);
    renderShapePop();
  };
  const up = (m) => {
    removeEventListener('pointermove', step); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', esc, true);
    if (m.type !== 'pointerup') { model = JSON.parse(before); ui.custom = { ...k0 }; renderSectionDom(sid); if (shapeUi === ui) renderShapePop(); } // a cancelled or escaped drag puts the color back, no undo step
    else { commit(before, `${key} changed`); addRecentColor(ui.custom.hex); if (shapeUi === ui) renderShapePop(); }
    renderBlockPanel();
  };
  // Escape ends the drag as a cancel does, before the popup's own Escape closes it.
  const esc = (ev) => { if (ev.key === 'Escape') up(ev); };
  addEventListener('pointermove', step);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  addEventListener('keydown', esc, true);
  step(e);
});
for (const t of ['mousedown']) shapePop.addEventListener(t, (e) => e.stopPropagation());
// The Custom map and hue handles from the keyboard (J14): Left and Right move saturation, Up and Down brightness, by 1 percent, and
// the hue by 1 degree; 10 with Shift. Each key is one undo step, and Cmd+Z on a handle takes it back with the focus kept there.
function nudgeCustom(handle, key, big) {
  const u = shapeUi, k = u.custom, isMap = !!handle.closest('.sh-map'), n = big ? 10 : 1, d = { ArrowLeft: -n, ArrowRight: n, ArrowUp: n, ArrowDown: -n }[key];
  const pct = (x) => Math.max(0, Math.min(100, Math.round(x * 100) + d)) / 100;
  if (isMap && (key === 'ArrowLeft' || key === 'ArrowRight')) k.s = pct(k.s);
  else if (isMap) k.v = pct(k.v);
  else if (key === 'ArrowLeft' || key === 'ArrowRight') k.h = Math.max(0, Math.min(360, Math.round(k.h) + d));
  else return;
  k.hex = hsvToHex(k);
  const before = JSON.stringify(model);
  if (u.section) {
    writeSecColor(u, colorCss({ rgb: rgbOf(k.hex), a: colorParts(secColorOf(u)).a }));
    renderSectionDom(u.sid);
    commit(before, 'Section color changed');
    renderShapePop();
    if (editSid) renderSectionPanel();
  } else {
    const b = B(sel.sid, sel.bid);
    writeShapeColor(b, u.kind, colorCss({ rgb: rgbOf(k.hex), a: colorParts(shapeColorOf(b, u.kind)).a }));
    renderSectionDom(sel.sid);
    commit(before, `${u.kind} changed`);
    renderShapePop();
    renderBlockPanel();
  }
}
const CUSTOM_HANDLE = '.sh-map > [role="slider"], .sh-hue > [role="slider"]';
shapePop.addEventListener('keydown', (e) => {
  const handle = e.target.closest?.(CUSTOM_HANDLE), which = handle && (handle.closest('.sh-map') ? '.sh-map > [role="slider"]' : '.sh-hue > [role="slider"]');
  const live = handle && shapeUi?.custom && (shapeUi.section || sel);
  if (live && (e.metaKey || e.ctrlKey) && !e.altKey && e.code === 'KeyZ') {
    e.preventDefault(); e.stopPropagation();
    if (gesture || document.body.classList.contains('is-preview')) return;
    if (e.shiftKey) redo(); else undo();
    if (shapeUi?.custom && (shapeUi.section || sel)) { renderShapePop(); if (shapeUi.section) { if (editSid) renderSectionPanel(); } else renderBlockPanel(); shapePop.querySelector(which)?.focus(); }
    return;
  }
  e.stopPropagation();
  if (e.key === 'Enter' && e.target.matches?.('[data-an-stagger]')) { e.preventDefault(); shapePop.querySelector('[data-an-clip="section-go"]')?.click(); return; }
  if (live && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.startsWith('Arrow')) { e.preventDefault(); nudgeCustom(handle, e.key, e.shiftKey); shapePop.querySelector(which)?.focus(); return; }
  if (e.key === 'Escape') closeShapePop();
});
bindShapeGridKeys(shapePop);
bindPopupKeys({
  panel: blockPanel, popup: shapePop, popupOpener: () => shapeUi?.opener, closePopup: closeShapePop,
  inlineLists: [
    { opener: '[data-blend-toggle]', list: '.bp-blend-doc .bp-listbox', sideArrows: true,
      close: () => { blendOpen = false; blendPrev.end(); renderBlockPanel(); } },
    { opener: '[data-bpstyle-toggle]', list: '.bp-bs-list [role="listbox"]', tabThrough: true,
      close: () => { bstyleOpen = false; renderBlockPanel(); } },
    { opener: '[data-anim="menu"]', list: '.an-menu',
      close: () => { anim.menu = false; renderBlockPanel(); } },
  ],
});
document.addEventListener('mousedown', (e) => { if (shapeUi && !shapePop.contains(e.target) && !e.target.closest('[data-shape-act], [data-acc-menu], [data-ff-menu], [data-sp-color], [data-image-sel], [data-appear]')) closeShapePop(); }, true);
// Button and image Content tabs: the text and the link (parity/findings/BUTTONEDIT.json). The
// text is one undo step when the field is left; each link change is one step.
function setButton(change, label) {
  if (!sel) return;
  const b = B(sel.sid, sel.bid);
  if (!b || (b.type !== 'button' && b.type !== 'image' && b.type !== 'stack' && b.type !== 'scrolling')) return; // a Stack keeps its link too (CAP-E7BOX2.json), and Scrolling (CAP-T12SCROLLLIST.json)
  const before = JSON.stringify(model);
  change(b);
  renderSectionDom(sel.sid);
  commit(before, label);
}
blockPanel.addEventListener('change', (e) => {
  const f = e.target.closest('input[data-content="label"]');
  if (!f) return;
  e.stopImmediatePropagation();
  const v = f.value;
  f.blur();
  setButton((b) => { b.label = v; }, 'Button text changed');
}, true);
// Code and embed (parity/findings/CODEEMBED.json, CODEMODAL.json). The canvas follows the typing; a
// text is one undo step when the field is left.
let codeBefore = null, codeIdle = 0;
// Rows follow the height of what is in the block, in whole pixels (CAP-T10ROWS.json, CAP-T10DOWN.json,
// CAP-T10PULL.json, CAP-T10EMBED.json, CAP-T10VIEW.json, CAP-T10FRESH.json). An embed's height is that of
// what is in it, margins included, and an empty one's is its 95 tall placeholder.
function codeHeight(b) {
  if (b.type === 'video') return blockEl(b.id)?.querySelector('.intrinsic')?.getBoundingClientRect().height ?? 0;
  if (b.type === 'embed' && !b.html) return 95;
  if (b.type === 'markdown') return blockEl(b.id)?.querySelector('.sqs-block-content')?.offsetHeight ?? 0; // its placeholder too (CAP-T10MD6.json)
  const c = blockEl(b.id)?.querySelector(b.type === 'code' ? '.sqs-code-container' : '.sqs-embed-container');
  if (!c) return 0;
  // Its elements' boxes, or a range for bare text: a range counts the text's own 23px runs, 1px over ten
  // paragraphs. A script's status box doesn't count (CAP-T10MD2.json).
  const status = c.querySelector(':scope > .sqs-blockStatus');
  if (b.type === 'code' && !status) return c.offsetHeight;
  const kids = [...c.children].filter((e) => e !== status).map((e) => e.getBoundingClientRect());
  const range = doc.createRange();
  range.selectNodeContents(c);
  const inner = kids.length ? Math.max(...kids.map((r) => r.bottom)) - Math.min(...kids.map((r) => r.top)) : range.getBoundingClientRect().height;
  if (b.type === 'code') return Math.round(inner);
  const margin = (e, side) => (e ? parseFloat(getComputedStyle(e)[side]) || 0 : 0);
  return Math.round(inner + margin(c.firstElementChild, 'marginTop') + margin(c.lastElementChild, 'marginBottom'));
}
// Inferred from those readings. A height takes ceil((height + gap - 1) / pitch) rows, and a fall gives
// up the same sum of the fall. A rise takes what it needs. A fall from a block that doesn't have more
// rows than it needs leaves it alone, so a block can stay well below what its content needs.
const codeRowsFor = (h, m) => Math.ceil((h + m.rg - 1) / m.pitch);
const rowsNow = (b) => codeHeight(b);
// A row's own height: content taller than its section stretches every row, and rows follow the content
// only by the height a row has with none of that (CAP-T10EMBED2.json).
function rowFloor(fe) {
  const probe = doc.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;height:calc(var(--container-width, 0px) * var(--row-height-scaling-factor, 0))';
  fe.append(probe);
  const h = probe.getBoundingClientRect().height;
  probe.remove();
  return h || 24; // the phone's rows are 24 tall at the least (render.js)
}
function fitRows(b, was) {
  if (b.type === 'code' && !String(b.html || '').trim()) return;
  const h = codeHeight(b);
  if (h === was) return;
  const fe = feEl(sel.sid), found = measure(fe), m = { ...found, pitch: rowFloor(fe) + found.rg }, L = lay(b), rows = L.area[2] - L.area[0], need = Math.max(1, codeRowsFor(h, m));
  const next = h > was ? Math.max(rows, need) : need >= rows ? rows : Math.max(1, rows - codeRowsFor(was - h, m));
  if (next === rows) return;
  const s = S(sel.sid), lowest = () => Math.max(...s.blocks.map((o) => o.layout?.[bp]?.area?.[2] ?? 1)), wasLowest = lowest();
  fitOthers(s, b, L.area, next - rows);
  L.area = [L.area[0], L.area[1], L.area[0] + next, L.area[3]];
  // The section's rows move by how far the lowest end moved, keeping any spare (CAP-T10ROWS3.json to CAP-T10ROWS6.json).
  s.rows[bp] = Math.max(s.rows[bp] + lowest() - wasLowest, lowest() - 1);
  renderSectionDom(sel.sid);
}
// What a block's rise or fall by n does to the others, by where they stand against its old end (CAP-T10ROWS4.json to
// CAP-T10ROWS6.json). At or below that end, in any column: moved by n. Across it, sharing columns: moved by n if it starts
// lower than the block, stopping at the block's new end on a fall; else its end moves, on a rise only. Inside it: stays.
function fitOthers(s, b, area, n) {
  const [top, left, end, right] = area, newEnd = end + n;
  for (const o of s.blocks) {
    const A = o !== b && o.layout?.[bp]?.area;
    if (!A) continue;
    const shares = A[1] < right && A[3] > left;
    if (A[0] >= end || (shares && A[0] > top && A[2] >= end)) {
      const to = n > 0 ? A[0] + n : Math.max(A[0] + n, Math.min(A[0], newEnd));
      A[2] += to - A[0];
      A[0] = to;
    } else if (shares && A[2] >= end && n > 0) A[2] += n;
  }
}
// The Markdown block's toolbar and keys, in the panel and in the Code Editor view (markdown-edit.js).
const mdLines = (f) => { const box = f.closest('.bp-code'); if (box.classList.contains('is-look')) paintCode(f); else box.querySelector('.bp-code-lines').innerHTML = Array.from({ length: f.value.split('\n').length }, (_, n) => n + 1).join('<br>'); };
const headOf = (f) => (f.selectionDirection === 'backward' ? f.selectionStart : f.selectionEnd);
// The look of an editor (CAP-T10LOOK.json): colours over the clear text, a number per line however it wraps, and
// the band on the line of the selection's moving end.
function paintCode(f) {
  const box = f?.closest('.bp-code.is-look');
  if (!box) return;
  const hl = box.querySelector('.bp-code-hl'), nums = box.querySelector('.bp-code-lines'), band = box.querySelector('.bp-code-band');
  const full = fullOf(f), lang = box.dataset.lang, head = realOf(f, headOf(f));
  const colour = codeLines(full, lang, f.selectionStart === f.selectionEnd ? head : null), shown = foldRows(f, colour);
  hl.innerHTML = shown.map((r) => `<div class="bp-code-l">${r.html || '<br>'}</div>`).join('');
  // The band and the number's mark are on the caret's line: none when a fold hides that line (CAP-T10FOLD5.json).
  const headLine = lineOf(full, head), on = shown.findIndex((r) => r.line === headLine), rows = [...hl.children], can = foldRanges(full, lang);
  nums.style.flexBasis = `${gutterWidth(colour.length, parseFloat(getComputedStyle(f).fontSize) || 14)}px`; // the view's text size (code-view-prefs.js)
  nums.innerHTML = rows.map((r, n) => {
    const line = shown[n].line, folded = foldedLine(f, line), fold = !folded && can.get(line);
    const chev = folded ? `<span class="bp-code-chev" title="Unfold line" data-fold-open="${folded.from}">›</span>` : fold ? `<span class="bp-code-chev" title="Fold line" data-fold="${fold[0]},${fold[1]}">⌄</span>` : '';
    return `<div class="bp-code-n${n === on ? ' is-on' : ''}" style="height:${r.offsetHeight}px">${line + 1}${chev}</div>`;
  }).join('');
  band.hidden = on < 0;
  if (on >= 0) { band.style.top = `${rows[on].offsetTop}px`; band.style.height = `${rows[on].offsetHeight}px`; }
  paintCodeSelection(f, hl, box.querySelector('.bp-code-sel'));
  scrollCode(f);
}
// A selection is drawn behind the colours: 16 tall on its first and last row, and as wide as the editor but for
// the last row, which stops at its end (CAP-T10LOOK.json).
function paintCodeSelection(f, hl, layer) {
  layer.textContent = '';
  if (f.selectionStart === f.selectionEnd) return;
  const base = hl.getBoundingClientRect(), range = document.createRange();
  const at = (i) => {
    const before = f.value.slice(0, i).split('\n'), row = hl.children[before.length - 1];
    let left = before.at(-1).length;
    // A row with a placeholder is that much taller to select (CAP-T10FOLD5.json).
    const ph = row.querySelector('.bp-code-ph'), rowTop = row.getBoundingClientRect().top - base.top;
    const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      if (left <= t.length) { range.setStart(t, left); range.collapse(true); const q = range.getBoundingClientRect(); return { x: q.left - base.left, top: ph ? rowTop + 2 : q.top + (q.height - 16) / 2 - base.top, h: ph ? 18 : 16 }; }
      left -= t.length;
    }
    const q = row.getBoundingClientRect(); // an empty line
    return { x: q.left - base.left, top: q.top + 3 - base.top, h: 16 };
  };
  const a = at(f.selectionStart), b = at(f.selectionEnd), L = 6, R = f.clientWidth - 2;
  const rect = (x, top, w, h) => { const e = document.createElement('div'); e.style.cssText = `left:${x}px;top:${top}px;width:${w}px;height:${h}px`; layer.append(e); };
  if (a.top === b.top) { rect(a.x, a.top, b.x - a.x, a.h); cutForFolds(hl, layer, base); return; }
  // Two rows side by side meet halfway across the gap between their letters.
  const near = b.top - a.top < 2 * 22, mid = (a.top + a.h + b.top) / 2;
  rect(a.x, a.top, R - a.x, near ? mid - a.top : a.h);
  if (!near) rect(L, a.top + a.h, R - L, b.top - a.top - a.h);
  rect(L, near ? mid : b.top, b.x - L, near ? b.top + b.h - mid : b.h);
  cutForFolds(hl, layer, base);
}
// A selection leaves a gap for a placeholder (CAP-T10FOLD5.json): to 1px before it, and on from its right edge.
function cutForFolds(hl, layer, base) {
  for (const ph of hl.querySelectorAll('.bp-code-ph')) {
    const q = ph.getBoundingClientRect(), left = q.left - base.left - 1, right = q.right - base.left, y = q.top - base.top + 9;
    for (const e of [...layer.children]) {
      const x = parseFloat(e.style.left), w = parseFloat(e.style.width), top = parseFloat(e.style.top), h = parseFloat(e.style.height);
      if (y < top || y > top + h || x >= right || x + w <= left) continue;
      if (x + w > right) { const rest = e.cloneNode(); rest.style.left = `${right}px`; rest.style.width = `${x + w - right}px`; layer.append(rest); }
      if (x < left) e.style.width = `${left - x}px`; else e.remove();
    }
  }
}
function scrollCode(f) {
  const box = f.closest('.bp-code.is-look');
  if (!box) return;
  box.querySelector('.bp-code-hl').style.transform = box.querySelector('.bp-code-sel').style.transform = `translate(${-f.scrollLeft}px, ${-f.scrollTop}px)`;
  box.querySelector('.bp-code-band').style.transform = `translateY(${-f.scrollTop}px)`;
  box.querySelector('.bp-code-lines').scrollTop = f.scrollTop;
}
function paintMdBar(f) {
  const bar = f?.closest('#block-panel, #code-modal')?.querySelector('.bp-md-bar');
  if (!bar) return;
  const st = mdState(fullOf(f), realOf(f, f.selectionStart), realOf(f, f.selectionEnd), realOf(f, headOf(f)));
  bar.querySelector('.bp-md-heading span').textContent = st.heading;
  for (const k of ['bold', 'italic']) bar.querySelector(`[data-md="${k}"]`).classList.toggle('is-dim', st.dim);
  for (const k of ['bold', 'italic', 'bullet', 'number', 'quote']) { const q = bar.querySelector(`[data-md="${k}"]`); q.classList.toggle('is-on', st[k]); q.setAttribute('aria-checked', String(st[k])); }
  // Link stays lit while its popover is open.
  const lk = bar.querySelector('[data-md="link"]');
  lk.classList.toggle('is-on', st.link || (!linkPop.hidden && !!linkTarget?.markdown));
}
// A toolbar press is one undo step, and typing before it another (CAP-T10MD7.json).
function flushMdStep() { if (codeBefore != null) { commit(codeBefore, 'Markdown changed'); codeBefore = null; } }
// Through the field's own edit, so its undo keeps working. The input event carries it to the block.
function writeMd(f, r) {
  f.focus();
  if (foldsOf(f)) { foldReplace(f, r); f.dispatchEvent(new Event('input', { bubbles: true })); paintMdBar(f); return; }
  f.setSelectionRange(0, f.value.length);
  if (r.value) document.execCommand('insertText', false, r.value); else document.execCommand('delete');
  f.setSelectionRange(r.start, r.end);
  paintMdBar(f);
}
const mdRootField = (root) => root.querySelector('textarea[data-content="markdown"]');
function pressMdBar(root, btn) {
  const f = mdRootField(root), v = fullOf(f), s = realOf(f, f.selectionStart), e = realOf(f, f.selectionEnd), k = btn.dataset.md;
  const list = root.querySelector('.bp-md-list');
  if (k === 'heading') { list.hidden = !list.hidden; btn.setAttribute('aria-expanded', String(!list.hidden)); btn.classList.toggle('is-on', !list.hidden); return; }
  if (k === 'link') { openMdLink(root, btn, s, e); return; }
  if (btn.classList.contains('is-dim')) return;
  flushMdStep();
  writeMd(f, k === 'bold' ? mdWrap(v, s, e, '**') : k === 'italic' ? mdWrap(v, s, e, '*') : mdLinesEdit(v, s, e, k));
  flushMdStep();
}
function pickMdHeading(root, level) {
  const f = mdRootField(root);
  closeMdList(root);
  flushMdStep();
  writeMd(f, mdHeading(fullOf(f), realOf(f, f.selectionStart), realOf(f, f.selectionEnd), level));
  flushMdStep();
}
function closeMdList(root) {
  const list = root.querySelector('.bp-md-list'), head = root.querySelector('.bp-md-heading');
  if (!list || list.hidden) return;
  list.hidden = true; head.classList.remove('is-on'); head.setAttribute('aria-expanded', 'false');
}
// Link (CAP-T10MD4.json, CAP-T10MD5.json, CAP-T10MD7.json): the popover under the button, 6px below it. A caret in a
// link shows that link with Edit, Copy and Remove Link. A page fills the field, and Enter or a press away writes it.
function openMdLink(root, btn, s, e) {
  // A link with no url, a bracket with no definition, lights Link but opens the form (CAP-T10SCORE2.json, CAP-T10FIX5.json).
  const urlIn = (t) => { const at = mdLinkIn(t, s, e); return at?.href == null ? null : at; };
  const f = mdRootField(root), link = urlIn(fullOf(f)), b = B(sel.sid, sel.bid), r = btn.getBoundingClientRect();
  flushMdStep();
  const target = { markdown: true, summary: !!link, href: link?.href || '', newTab: false, setNewTab() {},
    apply: (v) => {
      const q = mdRootField(root), at = urlIn(fullOf(q));
      if (!v && !at) return;
      flushMdStep();
      // A caret in a reference or bare bracket with no definition, or all of it selected, gets a definition (CAP-T10FIX3.json).
      const t = fullOf(q), ref = !at && mdLinkIn(t, s, e);
      writeMd(q, at ? (v ? mdChangeLink(t, at, v) : mdRemoveLink(t, at)) : ref?.label != null && (s === e || (s === ref.start && e === ref.end)) ? mdAddDefinition(t, ref, v, s, e) : mdSetLink(t, s, e, v));
      flushMdStep();
    },
    remove: () => { const q = mdRootField(root), at = urlIn(fullOf(q)); if (at) { flushMdStep(); writeMd(q, mdRemoveLink(fullOf(q), at)); flushMdStep(); } },
    done: () => { const q = mdRootField(root); if (q) { if (document.activeElement === document.body) q.focus(); paintMdBar(q); } },
  };
  openLinkPopover(b, (st) => ({ left: r.left + r.width / 2 - 164 - st.left, top: r.bottom + 6 - st.top, above: r.top - 6 - st.top }), target);
  btn.classList.add('is-on');
  if (link) { linkPop.innerHTML = mdLinkSummaryHtml(link.href); linkPop.classList.add('is-summary'); placeLinkPop(); }
}
// The code editor's full-screen view: its own copy of the code, which reaches the block on closing.
const codeModal = document.createElement('div');
codeModal.id = 'code-modal';
codeModal.hidden = true;
document.body.append(codeModal);
let codeDraft = null;
function openCodeModal(b) {
  if (b.type === 'markdown') flushMdStep();
  codeModal.hidden = false; // shown first: a field in a hidden view takes no focus, and the keys would go to the page
  drawCodeModal(b);
}
// The view drawn from the block: on opening, and after Undo or Redo while it is open.
// An Embed block's Embed data opens it too, in HTML with no Mode row (ours).
function drawCodeModal(b) {
  codeDraft = b.type === 'markdown' ? { html: b.text || '' } : b.type === 'embed' ? { html: b.html || '', mode: 'html', embed: true } : { html: b.html, mode: b.codeMode || 'html', showSource: !!b.showSource };
  codeModal.innerHTML = b.type === 'markdown' ? mdModalHtml(codeDraft.html) : codeDraft.embed ? embedModalHtml(codeDraft.html) : codeModalHtml(codeDraft);
  const f = codeModal.querySelector('textarea');
  f.focus();
  paintCode(f);
  if (b.type === 'markdown') paintMdBar(f);
}
const redrawCodeModal = () => { const b = !codeModal.hidden && sel && B(sel.sid, sel.bid); if (b && ['code', 'markdown', 'embed'].includes(b.type)) drawCodeModal(b); };
// Open file in the view (code-file.js): what was typed there first reaches the block as its own step, then the file's
// text (and, on a Code block, its Mode) as one more, so one Undo gives the field before.
function openCodeFile(text, mode) {
  const b = sel && B(sel.sid, sel.bid), d = codeDraft;
  if (!b || !d) return;
  const md = b.type === 'markdown';
  if (d.embed) { for (const t of [d.html, text]) setEmbedHtml(b, t); drawCodeModal(b); return; } // an embed keeps HTML whatever the file
  for (const next of [d, { html: text, mode: mode || d.mode, showSource: mode && !['html', 'markdown'].includes(mode) ? true : d.showSource }]) {
    if (md ? next.html === (b.text || '') : next.html === b.html && next.mode === (b.codeMode || 'html') && next.showSource === !!b.showSource) continue;
    const before = JSON.stringify(model), was = rowsNow(b);
    if (md) b.text = next.html; else { b.html = next.html; if (next.mode === 'html') delete b.codeMode; else b.codeMode = next.mode; if (next.showSource) b.showSource = true; else delete b.showSource; }
    renderSectionDom(sel.sid);
    fitRows(b, was);
    commit(before, md ? 'Markdown changed' : 'Code changed');
  }
  drawCodeModal(b);
}
// Embed data's text to the block as one undo step; empty takes the snippet away, as the panel's field does.
const embedHtmlIn = (b, v) => { if (v) { b.html = v; delete b.embedInvalid; } else delete b.html; };
function setEmbedHtml(b, v) {
  if ((b.html || '') === v) return;
  const before = JSON.stringify(model), was = rowsNow(b);
  embedHtmlIn(b, v);
  renderSectionDom(sel.sid);
  fitRows(b, was);
  commit(before, 'Embed data changed');
}
function closeCodeModal() {
  const d = codeDraft, b = sel && B(sel.sid, sel.bid);
  codeModal.hidden = true;
  codeDraft = null;
  if (b?.type === 'markdown') {
    const textWas = b.text || '';
    if (d.html !== textWas) {
      const before = JSON.stringify(model), was = rowsNow(b);
      b.text = d.html;
      renderSectionDom(sel.sid);
      fitRows(b, was);
      commit(before, 'Markdown changed');
    }
    const f = blockPanel.querySelector('textarea[data-content="markdown"]');
    if (f) { if (d.html !== textWas) f.setSelectionRange(d.html.length, d.html.length); else if (fullOf(f) !== (b.text || '')) { f.value = b.text || ''; dropFolds(f, f.value); } mdLines(f); f.focus(); paintMdBar(f); } // new text from the view: the caret ends it (CAP-T10FOLD5.json)
    return;
  }
  if (b?.type === 'embed' && d.embed) setEmbedHtml(b, d.html);
  if (!b || !(b.type === 'code' || (b.type === 'embed' && d.embed))) return;
  if (!d.embed && (d.html !== b.html || d.mode !== (b.codeMode || 'html') || d.showSource !== !!b.showSource)) {
    const before = JSON.stringify(model), was = rowsNow(b);
    b.html = d.html;
    if (d.mode === 'html') delete b.codeMode; else b.codeMode = d.mode;
    if (d.showSource) b.showSource = true; else delete b.showSource;
    renderSectionDom(sel.sid);
    fitRows(b, was);
    commit(before, 'Code changed');
  }
  renderBlockPanel();
  blockPanel.querySelector('[data-code-expand]')?.focus(); // back to Expand, where the keyboard was
}
for (const t of ['pointerdown', 'mousedown']) codeModal.addEventListener(t, (e) => e.stopPropagation());
codeModal.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('[data-code-modal="close"]')) closeCodeModal(); });
// A modal view: Tab and Shift+Tab go round its own controls (Close, the Mode row or Markdown bar, the code).
codeModal.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); closeCodeModal(); return; }
  if (e.key !== 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return;
  const all = [...codeModal.querySelectorAll('.code-modal-box :is(button, select, input, textarea, a[href])')].filter((x) => !x.disabled && !x.closest('[hidden]')), at = all.indexOf(document.activeElement);
  if (!all.length) return;
  if (at < 0 || (e.shiftKey ? at === 0 : at === all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
});
bindCodeChanges(codeModal); // the lines changed since the view opened, and Put back (code-changes.js)
bindCodeFile(codeModal, { field: () => codeModal.querySelector('.code-modal-box textarea'), text: fullOf, mode: () => (codeDraft?.mode ?? 'markdown'), markdown: () => !codeDraft?.mode, title: () => pageTitle(), open: openCodeFile });
codeModal.addEventListener('input', (e) => {
  if (!e.target.matches('textarea')) return;
  codeDraft.html = fullOf(e.target);
  mdLines(e.target);
  if (e.target.dataset.content === 'markdown') paintMdBar(e.target);
});
codeModal.addEventListener('change', (e) => {
  const c = e.target.dataset.content;
  if (c === 'codeMode') { codeDraft.mode = e.target.value; if (!['html', 'markdown'].includes(e.target.value)) codeDraft.showSource = true; }
  if (c === 'showSource') codeDraft.showSource = e.target.checked;
  if (c === 'codeMode') { const folds = foldsOf(codeModal.querySelector('textarea')); codeModal.innerHTML = codeModalHtml(codeDraft); adoptFolds(codeModal.querySelector('textarea'), folds); paintCode(codeModal.querySelector('textarea')); }
});
for (const root of [blockPanel, codeModal]) {
  // The selection stays, and leaving the field doesn't redraw the panel under the press.
  root.addEventListener('mousedown', (e) => { if (e.target.closest('.bp-md-bar button, .bp-code-expand')) e.preventDefault(); });
  root.addEventListener('click', (e) => {
    const level = e.target.closest('[data-md-level]');
    if (level) { pickMdHeading(root, Number(level.dataset.mdLevel)); return; }
    const btn = e.target.closest('[data-md]');
    if (btn && sel) pressMdBar(root, btn);
  });
  root.addEventListener('keydown', (e) => {
    const md = e.target.matches('textarea[data-content="markdown"]'), btn = md && sel && mdKey(e) && root.querySelector(`.bp-md-bar [data-md="${mdKey(e)}"]`);
    if (btn) { e.preventDefault(); pressMdBar(root, btn); return; }
    // Cmd+E and Cmd+Alt+C: inline code and a fence, one undo step each, with no bar button.
    const code = md && sel ? mdCodeKey(e) : null;
    if (code) { e.preventDefault(); const f = e.target; flushMdStep(); writeMd(f, (code === 'code' ? mdCode : mdFence)(fullOf(f), realOf(f, f.selectionStart), realOf(f, f.selectionEnd))); flushMdStep(); return; }
    // Cmd+Alt+= and Cmd+Alt+- raise and lower the selected lines' headings, one undo step (md-heading-shift.js).
    const by = md && sel ? mdHeadingShiftKey(e) : null;
    if (by) { e.preventDefault(); const f = e.target, v = fullOf(f), r = mdShiftHeadings(v, realOf(f, f.selectionStart), realOf(f, f.selectionEnd), by); if (r.value !== v) { flushMdStep(); writeMd(f, r); flushMdStep(); } return; }
    const level = md && sel ? mdHeadingKey(e) : null;
    if (level != null) { e.preventDefault(); pickMdHeading(root, level); return; }
    if (!md || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const f = e.target, v = fullOf(f), s = realOf(f, f.selectionStart), en = realOf(f, f.selectionEnd), r = e.key === 'Enter' ? mdEnter(v, s, en) : e.key === 'Backspace' ? mdBackspace(v, s, en) : null;
    if (r) { e.preventDefault(); writeMd(f, r); }
  });
  // Spreadsheet cells pasted make a table; a web address pasted over words in a line makes them its link; rich text (a web
  // page's, a document's) comes as Markdown, but for Shift+Cmd+V (md-html-paste.js). One undo step of the page.
  root.addEventListener('keydown', notePlainPaste);
  root.addEventListener('paste', (e) => {
    const f = e.target;
    if (!sel || !f.matches?.('textarea[data-content="markdown"]')) return;
    const v = fullOf(f), s = realOf(f, f.selectionStart), en = realOf(f, f.selectionEnd), plain = e.clipboardData?.getData('text/plain');
    const r = mdPasteTable(v, s, en, plain) || mdPasteLink(v, s, en, plain) || (plainPaste() ? null : mdPasteRich(v, s, en, e.clipboardData?.getData('text/html')));
    if (!r) return;
    e.preventDefault();
    flushMdStep();
    writeMd(f, r);
    flushMdStep();
  });
}
document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.bp-md-head')) { closeMdList(blockPanel); closeMdList(codeModal); } }, true);
document.addEventListener('selectionchange', () => { const f = document.activeElement; if (!f?.matches?.('.bp-code.is-look textarea')) return; paintCode(f); if (f.dataset.content === 'markdown') paintMdBar(f); });
// Folding (code-fold.js). A press on the column leaves the field, as a press on the page does; a press on a placeholder stays
// in it, and puts the caret at the fold's far end (CAP-T10FOLD7.json).
const lookField = (e) => e.target.matches?.('.bp-code.is-look textarea') ? e.target : null;
const foldChanged = (f) => { f.dispatchEvent(new Event('input', { bubbles: true })); paintCode(f); };
for (const root of [blockPanel, codeModal, expandRoot()]) { // expandRoot: the view a Code Injection or Custom CSS box opens (code-expand.js)
  root.addEventListener('mousedown', (e) => { if (e.target.closest('.bp-code-ph')) e.preventDefault(); });
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-fold], [data-fold-open]');
    if (!t) return;
    const box = t.closest('.bp-code'), f = box.querySelector('textarea'), onText = t.classList.contains('bp-code-ph');
    if (t.dataset.fold) { const [from, to] = t.dataset.fold.split(',').map(Number); toggleFold(f, from, to); } else {
      openFold(f, Number(t.dataset.foldOpen), onText);
      if (onText) f.focus();
    }
    if (!onText) { box.tabIndex = -1; box.focus(); }
    paintCode(f);
    if (f.dataset.content === 'markdown') paintMdBar(f);
  });
  root.addEventListener('beforeinput', (e) => {
    const f = lookField(e);
    if (!f || !foldsOf(f)) return;
    noteSelection(f);
    const way = /^delete\w*(Forward|Backward)$/.exec(e.inputType)?.[1];
    if (way && foldDelete(f, way === 'Forward')) { e.preventDefault(); foldChanged(f); }
  });
  root.addEventListener('input', (e) => { const f = lookField(e); if (f) syncFolds(f, e.inputType); }, true);
  root.addEventListener('keydown', (e) => {
    const f = lookField(e);
    // Cmd+Alt+[ folds at the caret and Cmd+Alt+] opens it (code-fold.js); Cmd+[ and Cmd+] stay indent (code-keys.js).
    const shut = e.key === '[' || e.key === '{' || e.code === 'BracketLeft', open = e.key === ']' || e.key === '}' || e.code === 'BracketRight';
    if (f && (shut || open) && (e.metaKey || e.ctrlKey) && e.altKey && !e.shiftKey) {
      e.preventDefault(); e.stopPropagation();
      if (foldKey(f, f.closest('.bp-code').dataset.lang, open)) { paintCode(f); if (f.dataset.content === 'markdown') paintMdBar(f); }
      return;
    }
    // Cmd+Alt+Shift+[ shuts every fold, Cmd+Alt+Shift+] opens them all, Cmd+Alt+Shift+0 to 9 shut those at that depth or deeper.
    const depth = /^Digit(\d)$/.exec(e.code)?.[1] ?? (/^\d$/.test(e.key) ? e.key : null);
    if (f && (shut || open || depth != null) && (e.metaKey || e.ctrlKey) && e.altKey && e.shiftKey) {
      e.preventDefault(); e.stopPropagation();
      if (depth == null && open ? unfoldAll(f) : foldAll(f, f.closest('.bp-code').dataset.lang, depth == null ? 0 : Number(depth))) { paintCode(f); if (f.dataset.content === 'markdown') paintMdBar(f); }
      return;
    }
    if (!f || !foldsOf(f)) return;
    if ((e.key === 'z' || e.key === 'Z') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.stopPropagation(); foldUndo(f, e.shiftKey); foldChanged(f); return; }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.metaKey && !e.ctrlKey && !e.altKey && foldArrow(f, e.key === 'ArrowRight', e.shiftKey)) { e.preventDefault(); paintCode(f); }
  }, true);
  // Copying takes the hidden lines too, and so does a drag, which the browser fills with what shows (ours, a drag was not read).
  root.addEventListener('dragstart', (e) => { const f = lookField(e), text = f && foldCopy(f); if (text != null) e.dataTransfer.setData('text/plain', text); });
  root.addEventListener('copy', (e) => { const f = lookField(e), text = f && foldCopy(f); if (text != null) { e.preventDefault(); e.clipboardData.setData('text/plain', text); } });
  root.addEventListener('cut', (e) => { const f = lookField(e), text = f && foldCopy(f); if (text != null) { e.preventDefault(); e.clipboardData.setData('text/plain', text); foldCut(f); foldChanged(f); } });
  // The field's own change never fires for an edit written from here.
  root.addEventListener('focusout', (e) => { const f = lookField(e); if (f && foldsOf(f) && codeBefore != null && root === blockPanel) f.dispatchEvent(new Event('change', { bubbles: true })); });
}
for (const root of [blockPanel, codeModal, expandRoot()]) root.addEventListener('scroll', (e) => { if (e.target.matches?.('.bp-code.is-look textarea')) scrollCode(e.target); }, true);
blockPanel.addEventListener('click', (e) => { if (sel && e.target.closest('[data-code-expand]')) openCodeModal(B(sel.sid, sel.bid)); });
const codeStep = (f) => { clearTimeout(codeIdle); if (codeBefore != null) { codeCommit = true; commit(codeBefore, f.dataset.content === 'code' ? 'Code changed' : f.dataset.content === 'markdown' ? 'Markdown changed' : 'Embed data changed'); } codeCommit = false; codeBefore = null; };
blockPanel.addEventListener('input', (e) => {
  const f = e.target.closest('textarea[data-content="code"], textarea[data-content="embedHtml"], textarea[data-content="markdown"]');
  if (!f || !sel) return;
  const b = B(sel.sid, sel.bid), pasted = e.inputType === 'insertFromPaste'; // a step of its own (ours, a paste was not read)
  if (pasted) codeStep(f);
  codeBefore ??= JSON.stringify(model);
  const was = rowsNow(b);
  if (f.dataset.content === 'code') b.html = fullOf(f);
  else if (f.dataset.content === 'markdown') b.text = fullOf(f);
  else embedHtmlIn(b, fullOf(f));
  renderSectionDom(sel.sid);
  fitRows(b, was);
  // A pause in the typing ends a step of the page's undo (CAP-T10STEPS.json, CAP-T10STEPS2.json; 400 ms lies inside what those show).
  clearTimeout(codeIdle);
  codeIdle = setTimeout(() => codeStep(f), 400);
  mdLines(f);
  if (f.dataset.content === 'markdown') paintMdBar(f);
  placeBlockPanel();
  if (pasted) codeStep(f);
});
blockPanel.addEventListener('change', (e) => {
  const f = e.target.closest('[data-content="code"], [data-content="embedHtml"], [data-content="markdown"]');
  if (f) { codeStep(f); return; }
  const c = e.target.closest('[data-content="codeMode"], [data-content="showSource"], [data-content="embedUrl"], [data-content="description"]');
  if (!c || !sel) return;
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model), was = rowsNow(b);
  if (c.dataset.content === 'codeMode') {
    // CSS, JavaScript and Plain Text turn Display Source Code on, and it stays on (CODEEMBED.json).
    if (c.value === 'html') delete b.codeMode; else b.codeMode = c.value;
    if (!['html', 'markdown'].includes(c.value)) b.showSource = true;
  }
  if (c.dataset.content === 'showSource') { if (c.checked) b.showSource = true; else delete b.showSource; }
  // No lookup service: a YouTube or Vimeo link plays in its own player, any other ends in the error.
  if (c.dataset.content === 'embedUrl') { if (c.value) { b.embedUrl = c.value; if (embedPlayer(c.value)) delete b.embedInvalid; else b.embedInvalid = true; } else { delete b.embedUrl; delete b.embedInvalid; } }
  if (c.dataset.content === 'description') { if (c.value) b.description = c.value; else delete b.description; }
  const draw = () => {
    renderSectionDom(sel.sid);
    if (b.type === 'code') fitRows(b, was); // read in the Code Editor view, inferred for the panel's own controls
    commit(before, `${c.dataset.content} changed on ${b.id}`);
    renderBlockPanel();
  };
  if (c.dataset.content === 'embedUrl' || c.dataset.content === 'description') keepContentFocus(c, draw); else draw();
  if (c.dataset.content === 'codeMode') showCodeMode(c.value, b); // the Mode list keeps the focus, so the panel doesn't redraw round it
});
// A Line's Style and Ends (line-style.js): each pick one undo step, drawn on the canvas at once.
bindLineStyle(blockPanel, (fn, label) => { if (!sel) return; const b = B(sel.sid, sel.bid); if (b?.type !== 'line') return; const before = JSON.stringify(model); fn(b); renderSectionDom(sel.sid); commit(before, label); renderBlockPanel(); });
function showCodeMode(mode, b) {
  const box = blockPanel.querySelector('.bp-code.is-look'), open = ['html', 'markdown'].includes(mode), src = blockPanel.querySelector('.bp-code-source');
  blockPanel.querySelector('.bp-code-guess')?.remove();
  blockPanel.querySelector('select[data-content="codeMode"]').value = mode;
  box.dataset.lang = mode;
  box.classList.toggle('is-wrap', open);
  paintCode(box.querySelector('textarea'));
  src.classList.toggle('is-locked', !open);
  src.querySelector('input').checked = !!b.showSource;
  src.querySelector('input').disabled = !open;
}
// Ours (code-detect.js): code pasted over the whole of a new Code block, its starter text or nothing, sets Mode from what the
// code is; the paste and the Mode are one undo step, and the note's Undo puts the Mode before back. Code already written keeps its Mode.
let codeGuess = null;
blockPanel.addEventListener('paste', (e) => {
  const f = e.target.closest?.('textarea[data-content="code"]');
  if (!f || !sel || f.closest('#code-modal')) return;
  const b = B(sel.sid, sel.bid), text = e.clipboardData?.getData('text/plain') || '', was = b.codeMode || 'html', mode = detectMode(text);
  if (b.type !== 'code' || !mode || mode === was || fullOf(f) !== f.value || ![CODE_STARTER, ''].includes(b.html ?? '') || f.value !== (b.html ?? '') || f.selectionStart !== 0 || f.selectionEnd !== f.value.length) return;
  e.preventDefault();
  clearTimeout(codeIdle);
  codeCommit = true;
  if (codeBefore != null) commit(codeBefore, 'Code changed');
  codeBefore = null;
  const before = JSON.stringify(model), rows = rowsNow(b);
  codeGuess = { bid: b.id, mode: was, showSource: !!b.showSource };
  f.setRangeText(text, 0, f.value.length, 'end');
  syncFolds(f, 'insertFromPaste');
  b.html = text;
  if (mode === 'html') delete b.codeMode; else b.codeMode = mode;
  if (!['html', 'markdown'].includes(mode)) b.showSource = true;
  renderSectionDom(sel.sid);
  fitRows(b, rows);
  commit(before, 'Code pasted');
  codeCommit = false;
  showCodeMode(mode, b);
  blockPanel.querySelector('.bp-code-top').insertAdjacentHTML('afterend', codeGuessHtml(CODE_MODES.find(([, v]) => v === mode)[0]));
  placeBlockPanel();
});
blockPanel.addEventListener('click', (e) => {
  if (!sel || !e.target.closest('[data-code-guess-undo]')) return;
  const b = B(sel.sid, sel.bid), g = codeGuess;
  codeGuess = null;
  if (!g || g.bid !== b?.id) { blockPanel.querySelector('.bp-code-guess')?.remove(); return; }
  const before = JSON.stringify(model), rows = rowsNow(b);
  if (g.mode === 'html') delete b.codeMode; else b.codeMode = g.mode;
  if (g.showSource) b.showSource = true; else delete b.showSource;
  renderSectionDom(sel.sid);
  fitRows(b, rows);
  commit(before, 'Mode set back');
  renderBlockPanel();
});
// An embedded video's Custom thumbnail: the switch and the picture, each one undo step. The picture
// checks are the Video block's (20 MB, a picture), and nothing is uploaded.
const setEmbedThumb = (fn, label) => { const b = B(sel.sid, sel.bid), before = JSON.stringify(model); fn(b); renderSectionDom(sel.sid); commit(before, label); renderBlockPanel(); };
blockPanel.addEventListener('click', (e) => { if (sel && e.target.closest('[data-embed-act="thumb"]')) blockPanel.querySelector('[data-embed-thumb-file]').click(); });
blockPanel.addEventListener('change', async (e) => {
  if (!sel) return;
  const s = e.target.closest('input[data-embed-thumb]');
  if (s) { setEmbedThumb((b) => { if (s.checked) b.embedThumb = true; else { delete b.embedThumb; delete b.embedThumbSrc; } }, 'Embed thumbnail'); return; }
  const tf = e.target.closest('input[data-embed-thumb-file]');
  if (!tf || !tf.files[0]) return;
  if (tf.files[0].size > 20 * 1024 * 1024) { tf.value = ''; fail('That picture is over 20 MB'); updateUi(); return; }
  const pic = await readPicture(tf.files[0]).catch(() => null);
  if (!pic) { tf.value = ''; fail('That file is not a picture'); updateUi(); return; }
  setEmbedThumb((b) => { b.embedThumbSrc = pic.src; }, 'Embed thumbnail picture');
});
blockPanel.addEventListener('click', (e) => {
  const a = e.target.closest('[data-embed]');
  if (!a || !sel) return;
  const b = B(sel.sid, sel.bid), v = a.dataset.embed;
  if (v === 'data' || v === 'back') { embedData = v === 'data'; renderBlockPanel(); return; }
  const before = JSON.stringify(model);
  if (v === 'code') b.embedAs = 'code'; else delete b.embedAs;
  commit(before, `Embed as ${v}`);
  renderBlockPanel();
});

// Accordion (parity/findings/ACCORDION.json). Each change is one undo step, and the block takes the
// rows its list needs, in both directions.
function showAccordionItem(b) {
  const lis = blockEl(b.id)?.querySelectorAll('.accordion-item');
  const n = accView?.startsWith('acc-item:') ? Number(accView.slice(9)) : -1;
  lis?.forEach((li, k) => { const on = k === n || (k === 0 && !!b.expandFirst); if (on) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open'); li.querySelector('button').setAttribute('aria-expanded', String(on)); });
}
// It follows its content and what's below moves with it. Growing moves every block that starts lower, in any column, even
// one that overlaps it. Shrinking moves only those at or past its old end (CAP-ACCBELOW.json to CAP-ACCBELOW4.json, CAP-ACCPHONE6.json).
function fitAccordion(b, s, need) {
  const L = lay(b), rows = L.area[2] - L.area[0], start = L.area[0], end = L.area[2], low = () => Math.max(...s.blocks.map((o) => o.layout[bp].area[2])), lowest = low();
  L.area = [start, L.area[1], start + need, L.area[3]];
  for (const o of s.blocks) { const a = o.layout[bp].area; if (o !== b && (need > rows ? a[0] > start : a[0] >= end)) o.layout[bp].area = [a[0] + need - rows, a[1], a[2] + need - rows, a[3]]; }
  if (need < rows) s.rows[bp] -= lowest - low(); else growRows(s);
  renderSectionDom(sel.sid); showAccordionItem(b);
}
// Escape from an item view whose edit made it grow gives the open item's rows back, to the nearest row, so the rows can
// stretch. Back doesn't, and neither does Escape with no edit (CAP-ACCPHONE7.json to CAP-ACCPHONE10.json). Read at one length of description.
// It joins the edit's undo step: one undo takes back the edit and the close together (CAP-T12READS-H.json).
function accordionEscape() {
  if (!accGrew || !sel || !accView?.startsWith('acc-item:')) return;
  const b = B(sel.sid, sel.bid), before = JSON.stringify(model), m = measure(feEl(sel.sid));
  accView = null; accGrew = false;
  showAccordionItem(b);
  const need = Math.max(1, Math.round((blockEl(b.id).querySelector('.accordion-items-container').offsetHeight + m.rg) / m.pitch));
  fitAccordion(b, S(sel.sid), need);
  if (JSON.stringify(model) !== before) { followPhoneRows(before); note('Item closed'); updateUi(); }
}
// Scrolling's rows (CAP-ROWSSCROLLING.json and -2.json, two reads alike): a change of its content's height fits the rows to
// it, both ways, in the view being edited: Wave Intensity 0 to 150 took 2 rows to 5, Medium 7, Small back to 5, Large 9.
// The other view stays, as an Accordion's does (inferred); for blocks below see setScrolling (CAP-T12PHONE3, CAP-T12BLOCKS).
// keep: the panel stays as it is (an item's Text taken when the field is left, so a press that left it still lands).
// Wave Intensity's rows on the desktop (CAP-T12WAVEDROP.json, 124 steps in six sessions, every path read twice): a line
// that grows takes the rows that hold it; a line that falls, by one step (30 px) or more, moves the block's foot up by the
// fall and snaps it down to the row pitch while the block has more rows than the new line needs (else they stay), at least
// 1 row, never more than it had, so the line can run over (180 to 90
// leaves 3 rows for a line that needs 4, 120 to 0 leaves 1). At 1600 wide a one-step fall plus the 11 px gap is just under
// a row (41.09), so there the foot rule gives the rows that hold the new line, as WAVEDROP's one-step reads have it; that
// wording holds at 1600 only. At 1100 (rows 21.75, pitch 32.75) they differ, and a one-step fall takes the foot rule: 180 to
// 150 takes 1/2/8/26 to 1/2/6/26, not the 1/2/7/26 that holds the 182 px line, 90 to 60 1/2/6/26 to 1/2/4/26 and 30 to 0
// 1/2/4/26 to 1/2/2/26, by presses (CAP-T12SNUGFALL.json) and by a drag one value at a time or ArrowLeft keys alike
// (CAP-T12SNUGSTEPS.json), R1 and R2 alike. So every desktop fall takes the foot rule (setScrolling). Not read: the items.
// The press's change after its input moves no
// rows: the input took the step. Speed, Direction and Pause on hover move no rows either, also when a fall left the line
// running over (CAP-T12WAVEREFIT.json, four orders, each read in two sessions); for Fade edges, Item Spacing, Text Size and a
// block made taller by hand see below (CAP-T12REFIT2.json).
// Wave Intensity's rows in the phone view (CAP-T12WAVEPHONE.json, nine paths, each read in two sessions) follow their own rule:
// a line that grows takes the rows that hold it, running over by up to 0.13 of a row (a 60 line keeps 2 rows of 59, as a
// stand-in's phone height does); a fall from a line that ran over its rows keeps them, down to the rows that hold the new line;
// a fall from a line that fit moves the foot up by the fall, also a fall of one step, and snaps it down (180 to 150 leaves 5
// rows for a line that needs 6). The give on that snap is read between 0.03 and 0.114 of a row: 180 to 90 to 30 keeps 2 rows
// for 1.971, and Large, 90, Small leaves 3 rows for 3.886 (CAP-T12PHONESIZE.json KD and KP, R1 and R2 alike); 0.07 here.
// The desktop rows stay. After such a fall Speed, Fade edges and Item Spacing keep the phone rows and Medium text size refits
// them (CAP-T12PHONE3.json, R1 and R2 alike); Text Style, Direction and Pause on hover keep them too (CAP-T12BLOCKS.json, plans
// A, B and C, R1 and R2 alike). Not read in the phone view: the items.
// Each view's rows go by its own Wave Intensity (scrolling-panel.js waveIn): a phone change leaves the desktop line flat, and a
// desktop move after it keeps the desktop rows (CAP-T12WAVEVIEWS.json, CAP-T12FOLLOW.json V).
const scrollContent = (b) => blockEl(b.id)?.querySelector('.sqs-block-content')?.offsetHeight ?? 0;
// A drag in the phone view takes those rules at each value as it goes, held: 90 pressed, a drag out to 180 and back at 300 ms
// shows 1/2/6/10 at 150 on the way back, 1/2/6/10 at 120 and 1/2/4/10 at 90, 80 ms after each move, and 90 stays 1/2/4/10
// held 2.5 s and after the let go (CAP-T12HELD.json H, R1 and R2 alike; the same let go in CAP-T12WAVEDRAG.json B and C,
// CAP-T12PHONEDRAG.json, a fast drag 180 to 0 leaves 1 row). Not read: a touch drag held, a view switch while held.
const phoneFall = (m, rows0, c0, h0, fall, fit) => (c0 > h0 + 0.5 ? Math.min(rows0, fit) : Math.max(1, Math.floor((h0 - fall) / m.pitch + 0.07)));
function setScrolling(change, label, before = JSON.stringify(model), live = false, keep = false) {
  const b = B(sel.sid, sel.bid), w0 = waveIn(b, bp), c0 = scrollContent(b), a0 = lay(b).area, rows0 = a0[2] - a0[0], prev = JSON.stringify(model);
  change(b);
  renderSectionDom(sel.sid);
  const m = formPitch(b), w = waveIn(b, bp), phone = bp === 'mobile' && w !== w0, a = lay(b).area, fall = c0 - scrollContent(b);
  // A Text Size press that makes the line fall in the phone view takes the phone fall rule too: Large (1/2/5/10, a 128 px
  // line) to Medium (68 px) takes the foot up by the fall and snaps it down, to 1/2/3/10, not the 1/2/4/10 that holds the
  // line (CAP-T12PHONEHOLD.json XV, R1 and R2 alike, and PV). The other falls take it too: Medium or Large to Small leave
  // 1/2/2/10, a block made 1/2/6/10 by hand 1/2/4/10, a line over its rows keeps them (Large, Medium, Small: 1/2/3/10), a
  // twin holds the follower, and after Wave 90 (a drag or a press) Small leaves 1/2/4/10 (CAP-T12PHONESIZE.json, R1 and R2
  // alike). Not read: Text Size's more in the phone view.
  const sizeFall = bp === 'mobile' && w === w0 && fall > 0 && /^Text size /.test(label);
  const fit = phone || sizeFall ? Math.max(1, Math.ceil(contentRows(b, m, false, false, true) - 0.13)) : contentRows(b, m), h0 = rows0 * m.pitch - m.rg;
  let need = fit;
  // A growth keeps the rows of a block made taller by hand while its line fits in them, then takes the rows the line needs:
  // on the desktop 1/2/4/26 at Wave 0 stays 1/2/4/26 held at 30 and 60 and takes 1/2/5/26 at 90 (CAP-T12SHORT.json C, R1 and
  // R2 alike); in the phone view 1/2/12/10 stays at a press to 150, and the press to 90 then takes off the line's fall, 2
  // rows, to 1/2/10/10 (phoneFall; CAP-T12REFIT3.json G3, R1 and R2 alike).
  // A fall of two steps or more moves the foot only while the block has more rows than the new line needs; with no more, they
  // stay: 150, 60 and 0 leave 1/2/3/26 at 0 (2 rows, a 94 line running over them, to a 34 line that needs 2), where 180, 90
  // and 0 or 30 take 3 rows to 1/2/2/26 (CAP-T12SHORT.json H, R3 and R4 alike; CAP-T12SHORTFALL.json HA to HE, two sessions,
  // a Text block or a second Scrolling block alike). A desktop Text Size fall takes the same rule, and the blocks below
  // follow as on a Wave fall: Large to Medium takes 1/2/10/26 to 1/2/7/26, not the 1/2/8/26 that holds the line, and a Text
  // block at 8/2/10/10 to 5/2/7/10; Small then 1/2/5/26, the Text block staying on the new foot (CAP-T12SHORT I, R3 and R4;
  // CAP-T12SHORTFALL IB, two sessions). Not read: a fall from 3 rows or more to a line that still needs them all, a Text Size
  // fall under 60 px (it refits, as before), Text Size in the phone view (see sizeFall above for its fall).
  // A fall of one step on a block made taller by hand (more rows than its line needed before the step) takes the same rule:
  // 1/2/12/26 at 180 (a line that needs 1/2/7/26), 150 takes it to 1/2/11/26, one row, not to the 1/2/6/26 that holds the
  // new line, and a Text block placed at 8/2/13/10, 8/2/12/10 or 6/2/12/10 stays (CAP-T12HANDFALL.json L1 to L3, R1 and R2
  // alike). A drag one value at a time, ArrowLeft keys and presses take one row a step the same way, 1/2/12/26 at 180 to
  // 1/2/6/26 at 0, where one press to 0 leaves 1/2/7/26 (CAP-T12HANDSTEPS.json A and B, R1 and R2 alike). Not read: a
  // block made taller by hand in other columns.
  // A snug block takes it too (no test of the rows the old line needed): at 1100 wide 180 to 150 leaves 5 rows for a line
  // that needs 6 (CAP-T12SNUGFALL.json, above). A Text Size fall takes it from 60 px (not read under that: it refits).
  // Text Size's more takes it too, typed in its field or pressed on its range (label 'size <rem>'): Large to 5 rem leaves
  // 1/2/8/26, to 5.6 rem 1/2/8/26 too for a line that needs 1/2/9/26, and a Text block at 8/2/10/10 stays; then 3 or 3.7 rem
  // 1/2/6/26, the Text block up to 6/2/8/10 (CAP-T12SIZERANGE.json TA and TB, two rounds alike). A press's change after its
  // input (no fall left) keeps the rows the input left. Not read: a drag on the range, a fall in rem under 60 px.
  const sized = bp === 'desktop' && w === w0 && /^(Text size|size) /.test(label);
  if ((phone || sizeFall) && fall > 0) need = phoneFall(m, rows0, c0, h0, fall, fit);
  else if (phone) need = fall < 0 ? Math.max(rows0, fit) : fit;
  else if ((w !== w0 && fall > 0) || (sized && fall >= m.pitch)) need = rows0 > fit ? Math.max(1, Math.floor((Math.max(h0, c0) - fall) / m.pitch + 1e-6)) : rows0;
  else if (w !== w0 && fall < 0) need = Math.max(rows0, fit);
  else if (sized && fall === 0 && /^size /.test(label)) need = rows0;
  // Fade edges and Item Spacing keep them too, after a fall and on a block made taller by hand; Text Size refits to the new line
  // (CAP-T12REFIT2.json, R1 and R2 alike). Text Style keeps them as well: Paragraph after a fall leaves the rows and the line's
  // height as they were, on the desktop and in the phone view (CAP-T12BLOCKS.json, plans H and A, R1 and R2 alike). Not read:
  // Text Style back to Heading (it keeps them too; inferred), the items.
  else if (w === w0 && /^(wave|speed|direction|pauseHover|fadeEdges|spacing|scrollStyle) /.test(label)) need = rows0;
  // A block below the Scrolling block follows its foot, down as it grows and up as it shrinks, and the section keeps the rows
  // under the lowest block (CAP-T12PHONE3.json, in the phone view: a Text block and a second Scrolling block on the row the
  // foot ends on, R1 and R2 alike). The blocks that follow are those that share a column with it and start on or below its
  // top row, also with rows between and three of them; a block above it, or beside or below it in other columns, stays
  // (CAP-T12BLOCKS.json, plans U, D, E, F, G, N, O and M, R1 and R2 alike). The desktop does the same: a Text block under
  // it, a row below, or on its rows from its top follows, one below in other columns stays (CAP-T12BLOCKS.json, plans I, K,
  // Q and R, R1 and R2 alike). Not read: a block that starts above its top and reaches below it, a block hidden in the view
  // (it stays), Text Size or an item with a block below.
  // A drag on the desktop (live 'drag': the range's moves while held, not a press's own input) takes them down as the foot
  // grows, and as it falls it takes them up as a press does (below): Text blocks at 6/2/8/10 and 8/2/10/10, a drag 0 out to
  // 180 (10/2/12/10, 12/2/14/10), back to 90 (8/2/10/10, 10/2/12/10) and out again (10/2/12/10, 12/2/14/10); after a 90
  // press, a Text block on the foot at 3/2/5/10 goes to 5/2/7/10 at 180 and stays there back down, one at 10/2/12/10 follows
  // the foot down and up (CAP-T12DRAGFALL.json WT, R1 and R2 alike, WD, R2 and R3 alike; D in CAP-T12WAVEDRAG.json and s, t,
  // u in CAP-T12DRAGAGAIN.json end the same). A real touch tap on the panel while the mouse holds the range changes none of
  // it (WL, R1 and R2 alike). The phone view's blocks follow it back up (B). Not read: a desktop drag's fall after a pause of
  // a second or more.
  // A fall on the desktop, by a press or a drag and of any size, leaves a block that starts above the old foot while it starts
  // on or above the new foot, and takes it up by the foot's fall once the new foot is above its top. 180 then 150 takes the
  // Scrolling block from 1/2/7/26 to 1/2/6/26 and a Text block at 5/2/7/10 stays, the section at 12 rows (CAP-T12TOPFALL.json
  // P, and by ArrowLeft CAP-T12WAVEKEYS.json K); 180 then 120 (1/2/5/26) leaves it there too and takes one at 6/2/8/10 to
  // 4/2/6/10; 180 then 90 (1/2/4/26) takes it to 2/2/4/10 and leaves one at 3/2/5/10; a drag 150 then 90 in one move leaves
  // one at 4/2/6/10 (CAP-T12DRAGJUMP.json JA, JB, JD, JE, JF, JH, JI and JJ, R1 and R2 alike, presses and drags alike;
  // CAP-T12TOPFALL.json Q, I, Y). A block at or under the old foot follows it up: 7/2/9/10 to 6/2/8/10, a row below 8/2/10/10
  // to 7/2/9/10, 150 to 120 6/2/8/10 to 5/2/7/10, and by ArrowLeft (CAP-T12BELOW.json a to d, R1 and R2 alike).
  const refit = need !== a[2] - a[0];
  // The phone view's fall takes the stay rule too (scrollRows' stay): a block that starts above the old foot stays while it
  // starts on or above the new foot. A Text block at 6/2/8/10 under 1/2/8/10 at 180 stays as 120 takes the foot to 6 and
  // goes onto the foot at 2/2/4/10 as 0 takes it to 2, as one at 4/2/6/10 does; a Text Size fall the same (CAP-T12PHONETOP.json
  // KA, KB and KE; CAP-T12PHONESIZE.json KH; R1 and R2 alike).
  if (refit) scrollRows(b, a, need, live, (w !== w0 || sized || sizeFall) && fall > 0);
  // The phone stack from the desktop before this step (waveAlone), a drag's live step too; its commit then leaves it. A fall of
  // two steps or more that leaves the rows sets it too: H's 0 turns it, the second first (CAP-T12SHORT.json H, R3 and R4;
  // CAP-T12SHORTFALL.json HA and HE). Not read: another step that leaves the rows.
  const kept = !refit && !phone && (w !== w0 || sized) && fall >= m.pitch;
  if ((refit || kept) && bp === 'desktop') { followPhoneRows(prev, null, false, null, refit || 'kept'); waveAlone = ''; }
  // A pending foot move follows the live steps after it, so the drag's last model is the one its commit takes.
  if (footAt !== null) footAt = JSON.stringify(model);
  if (waveAlone !== null) waveAlone = JSON.stringify(model);
  if (live) return;
  commit(before, label);
  if (!keep) renderBlockPanel();
}
// The Scrolling block b (area a) takes need rows, and the blocks below follow its foot (setScrolling).
// stay: a fall (a Wave or Text Size step), where a block that starts on or above the new foot stays (a[0] + need: the new foot).
// s: its section (an undo's refit has no selection).
function scrollRows(b, a, need, live, stay = false, s = S(sel.sid)) {
  const f0 = a[2], r0 = s.rows[bp], low = () => Math.max(...s.blocks.map((o) => o.layout[bp].area[2])), l0 = low();
  // A block that ends above the old foot, on the Scrolling block's rows, neither follows nor is stretched (twins below): in
  // the phone view a Text block on 3/2/5/10 inside a block made 1/2/12/10 by hand stays as the fall to 90 takes the foot to
  // 10 (CAP-T12REFIT3.json G3, R1 and R2 alike), and on a growth (CAP-T12GROWSHORT.json Ga to Gc). A fall (stay) is
  // the exception: once the new foot is above its top it goes up by the foot's fall, as one that ends lower does. At 1100,
  // 180 takes the Text block as added to 6/2/8/10 under 1/2/8/26; the Scrolling block made 1/2/9/26 by hand, 90 takes it to
  // 1/2/5/26 and the Text block up by 4, to 2/2/4/10, the section from 13 rows to 9 (CAP-T12UNDOOVER.json WH and WI, R1 and
  // R2 alike). The phone view's fall is the same (CAP-T12PHONETOP.json KA, KB and KE, R1 and R2 alike). Not read: a Cmd+Z's
  // fall (refitScrollingUndone) or a desktop Text Size fall with such a block; both take the same rule.
  const follows = (o) => { const q = o.layout[bp].area; return q[0] >= (stay ? a[0] + need + 1 : a[0]) && (stay || q[2] >= f0) && q[1] < a[3] && q[3] > a[1]; };
  // A block with the Scrolling block's own area is stretched with it, not moved, in either view and of any kind: its top
  // stays, its end follows the foot down as it grows, and it stays as the foot falls. Two Scrolling blocks on 1/2/3/26, 150
  // takes both to 1/2/6/26 and 0 leaves the second there; a Text block on 1/2/3/10 under a Scrolling block made 1/2/3/10
  // the same; in the phone view a Text block or a second Scrolling block moved onto the top row (both 1/2/3/10), 150 takes
  // it to 1/2/7/10 and 0 leaves it (CAP-T12BELOW.json l, m, p, h, i and k, CAP-T12TOPFALL.json F, CAP-T12PAUSEBACK.json W
  // by a drag, R1 and R2 alike). A block on the top row with another area moves (q, n and r below).
  // A block with the same top row and columns but another end, as the second Scrolling block 1/2/6/26 after 150 and 0 left
  // the first 1/2/2/26, is stretched by the foot's growth too: 90 takes the first to 1/2/5/26 and it to 1/2/9/26; in the
  // phone view 1/2/7/10 to 1/2/10/10 (CAP-T12TWIN.json v and x, R1 and R2 alike).
  // Only one that ends on or below the old foot: a shorter one stays, neither stretched nor moved. A second Scrolling block
  // on 1/2/3/26 under the first made 1/2/4/26 by hand stays as 150 takes the first to 1/2/6/26, and 180 after 0 (the first
  // 1/2/2/26) stretches it to 1/2/8/26 with the first 1/2/7/26; a Text block on 1/2/3/10 under the Scrolling block made
  // 1/2/5/10 stays as 180 takes it to 1/2/7/10 (CAP-T12SHORT.json A, R1 and R3 alike, and B, R1 and R2 alike); a drag does
  // the same (C, R1 and R2 alike). Not read: the phone view.
  const blocks = s.blocks.filter((o) => o !== b && !o.layout[bp].hidden);
  const onTop = blocks.filter((o) => { const q = o.layout[bp].area; return q[0] === a[0] && q[1] === a[1] && q[3] === a[3]; });
  const twins = onTop.filter((o) => o.layout[bp].area[2] >= f0);
  const below = blocks.filter((o) => !onTop.includes(o) && follows(o));
  setFormRows(b, s, need, true);
  if (below.length || twins.length) {
    // A block the fall would take onto the Scrolling block's top row or above lands on its foot instead, just under it:
    // 150 then 0 leaves a Text block from 1/2/3/10 at 2/2/4/10, 180 then 60 at 3/2/5/10; 180 then 90 moves it the plain way,
    // to 2/2/4/10 on the block's rows (CAP-T12TOPFALL.json, desktop, R1 and R2 alike; in the phone view CAP-T12BELOW.json j
    // and r, R1 and R2 alike).
    const foot = lay(b).area[2], dy = foot - f0;
    for (const o of twins) if (dy > 0) o.layout[bp].area[2] += dy;
    // A desktop drag's growth takes every block below down, as a press does, also after its foot has fallen: from 0, Text
    // blocks at 6/2/8/10 and 8/2/10/10 go down by each step of the foot, 60 (foot 4) 7/2/9/10 and 9/2/11/10, 180 (foot 7)
    // 10/2/12/10 and 12/2/14/10, and a press 90 then 180 takes one from 6/2/8/10 or 8/2/10/10 down by 2 and 2 more
    // (CAP-T12HELD.json W, X and Y, R1 and R2 alike); after the way back took them up, the growth out again takes them down
    // (CAP-T12DRAGFALL.json WT and WD). Not read: a growth after a fall of the value that left the foot where it was.
    // On a fall the blocks that follow go up together: when one lands on the foot, the others go up by its move, not by the
    // foot's. 180 to 0 takes 1/2/7/26 to 1/2/2/26, a Text block from 5/2/7/10 onto the foot at 2/2/4/10 and one at
    // 12/2/14/10 to 9/2/11/10, not 7/2/9/10, also one in other columns, 12/14/14/20 to 9/14/11/20 (CAP-T12DRAGJUMP.json JC
    // by a drag and JG by presses, CAP-T12FALLZERO.json K1 and K2, R1 and R2 alike). The phone view does the same: with
    // the first Text block on the second row (2/2/4/10), 150 then 0 takes 1/2/7/10 to 1/2/2/10, it from 6/2/8/10 onto the
    // foot at 2/2/4/10 and the second from 9/2/11/10 to 5/2/7/10, not 4/2/6/10; 90, 180 and 0, by presses or a drag 180 to
    // 0 in one move, take the second from 10/2/12/10 to 5/2/7/10; the first on the top row made 1/2/3/6 and the second at
    // 5/6/7/10, in other columns, 150 then 0 take them from 5/2/7/6 and 9/6/11/10 to 2/2/4/6 and 6/6/8/10
    // (CAP-T12PHONESHARE.json Y1 to Y4, R1 and R2 alike). Not read: two blocks that would land on the foot from different
    // rows, a phone fall by Text Size.
    let up = Math.max(dy, ...below.map((o) => o.layout[bp].area[0]).filter((t) => t + dy <= a[0]).map((t) => foot - t));
    // On a desktop fall they go up no further than the end of a block that stays above one of them in its columns, landing
    // just under it: at 1100, the Scrolling block made 1/2/9/26 by hand, a Text block at 5/2/7/10 (on the new foot) and one
    // at 10/2/12/10, 90 takes the foot to 1/2/5/26, leaves the first and takes the second up by 3 to 7/2/9/10, not by the
    // foot's 4, the section from 13 rows to 10 (CAP-T12HANDLOW.json WQ, R1 and R2 alike). The move is one for all of them:
    // a third Text block at 10/14/12/22, in other columns, goes up by the same 3, to 7/14/9/22, not by the foot's 4
    // (CAP-T12HANDSPREAD.json XA, R1 and R2 alike). A block that stays holds a follower back only when the move would take
    // the follower into it: with the second Text block at 7/2/9/10, its top on the first's end, the foot's 4 takes it clear
    // above the first, to 3/2/5/10, the section to 11 rows; at 8/2/10/10, a row lower, it goes up by 1 to 7/2/9/10
    // (CAP-T12HANDEDGE.json XB and XC, R1 and R2 alike). Its top on the end of a first that the foot's 4 would take it into,
    // it stays: a top-row twin ending at the old foot (1/2/9/10) or a block ending there from lower down (5/2/9/10) with the
    // second at 9/2/11/10, or a twin ending above it (1/2/7/10) with the second at 7/2/9/10, the section staying 13 rows
    // (CAP-T12TWINEDGE.json XD, XE and XF, R1 and R2 alike). Only the foot's own fall decides which blocks hold: the move
    // stops under the lowest end among them and is not worked out again, even when it then takes a follower into another
    // block that stays. Blocks that stay at 2/2/4/6 and 4/6/6/10 (either added first), a follower at 6/2/8/10: the foot's 4
    // would take it into the first, so it goes up by 2, to 4/2/6/10, right over the second; one at 7/2/8/10 goes up by 3, to
    // 4/2/5/10; two followers, 7/2/9/10 over a block at 5/2/6/10 and 6/14/8/22 under one at 2/14/4/22, go up by 2, to 5/2/7/10
    // and 4/14/6/22 (CAP-T12HANDPASS.json XH, XK, XI and XJ, R1 and R2 alike). A block that stays in other columns (or with
    // only a column line shared) holds none; a drag, a Cmd+Z and a Text Size fall take the rule as a press does; so does the
    // phone view's fall: 1/2/9/10 at 180, 90 takes the foot up by 3 and a follower at 9/2/11/10 up by 2, to 7/2/9/10, under a
    // block that stays at 5/2/7/10 (CAP-T12HANDHOLD.json XL to XR, R1 and R2 alike). In the phone view the hold also takes a
    // top-row twin (1/2/9/10 on the Scrolling block made 1/2/9/10: the follower at 9/2/11/10 stays), a block that stays
    // outside the Scrolling block's columns but inside the follower's (1/2/9/6, 5/6/7/10: up 2, to 7/2/9/10), a drag 180>90
    // in one move, held and let go, and a Text Size fall (Large 1/2/5/10, a block at 2/2/4/10, Medium takes the follower from
    // 5/2/7/10 up by 1, to 4/2/6/10) (CAP-T12PHONEHOLD.json XS to XV, R1 and R2 alike). Not read: a phone fall with two
    // blocks that stay, the items. A phone Cmd+Z only grows (refitScrollingUndone), so it never reaches the hold.
    if (stay || (bp === 'mobile' && dy < 0)) {
      const fall = up;
      for (const o of below) {
        const q = o.layout[bp].area;
        for (const x of blocks) { const r = x.layout[bp].area; if (!below.includes(x) && r[2] <= q[0] && r[0] < q[2] + fall && r[1] < q[3] && r[3] > q[1] && r[2] - q[0] > up) up = r[2] - q[0]; }
      }
    }
    for (const o of below) { const q = o.layout[bp].area, h = q[2] - q[0], top = q[0] + up <= a[0] ? foot : q[0] + up; q[0] = top; q[2] = top + h; }
    if (bp === 'mobile' && dy) footAt = '';
    s.rows[bp] = r0 + low() - l0;
    renderSectionDom(s.id);
  }
}
wireScrolling(blockPanel, {
  block: () => (sel && !sel.more?.length && B(sel.sid, sel.bid)?.type === 'scrolling' ? B(sel.sid, sel.bid) : null),
  set: setScrolling,
  // Text Size's more on or off: the panel's, no undo step and no change to the block.
  more: (on) => { scrMore = on ? sel.bid : null; if (on) renderBlockPanel(); },
  snapshot: () => JSON.stringify(model),
  commit: (before, label, held = false, force = false) => { panelHeld = held; try { commit(before, label, force); } finally { panelHeld = false; } },
  // An arrow key under a second after the last one joins its step: the step it took is taken off, to be taken again.
  merge: (before) => { if (undoStack.at(-1) !== before) return false; undoStack.pop(); return true; },
  undos: () => undoRuns,
  phone: () => bp === 'mobile',
  view: (n) => { scrView = n == null ? null : { bid: sel.bid, n }; renderBlockPanel(); },
});
function setAccordion(change, label, before = JSON.stringify(model)) {
  const b = B(sel.sid, sel.bid), s = S(sel.sid), was = contentRows(b, measure(feEl(sel.sid)));
  change(b);
  renderSectionDom(sel.sid);
  showAccordionItem(b);
  const L = lay(b), rows = L.area[2] - L.area[0], need = contentRows(b, measure(feEl(sel.sid)));
  // Content that shrinks doesn't grow a block that was already short of it: a new one's 5 phone rows stay at 2 items (CAP-ACCPHONE.json to CAP-ACCPHONE6.json).
  if (rows !== need && !(need < was && need > rows)) {
    if (need > rows && accView?.startsWith('acc-item:')) accGrew = true;
    fitAccordion(b, s, need);
  }
  commit(before, label);
  renderBlockPanel();
}
blockPanel.addEventListener('click', (e) => {
  const a = e.target.closest('[data-acc]');
  const s = e.target.closest('button[data-acc-set]');
  const st = e.target.closest('button[data-acc-step]');
  // A step stays within the limits; at a limit the button stays on and the value stays (CAP-T12READS-D.json).
  if (st && sel) { const k = st.dataset.accStep; setAccordion((b) => { b[k] = Math.max(Number(st.dataset.min), Math.min(Number(st.dataset.max), accCustomFrom(b, k) + Number(st.dataset.v))); }, `${k} ${st.dataset.v > 0 ? 'up' : 'down'}`); return; }
  if ((!a && !s) || !sel) return;
  if (s) {
    const k = s.dataset.accSet, v = s.dataset.v;
    setAccordion((b) => {
      if (k === 'iconLeft') { if (v === 'left') b.iconLeft = true; else delete b.iconLeft; }
      else if (v === 'custom') b[k] = accCustomFrom(b, k);
      else if (v === 'left') delete b[k];
      else b[k] = v;
    }, `${k} ${v}`);
    return;
  }
  const [act, arg] = a.dataset.acc.split(':'), n = Number(arg);
  if (act === 'open') { accView = `acc-item:${n}`; accGrew = false; renderBlockPanel(); return; }
  if (act === 'back') { accView = null; accGrew = false; renderBlockPanel(); return; }
  if (act === 'dividers') { accView = 'acc-dividers'; renderBlockPanel(); return; }
  if (act === 'title' || act === 'desc') { accView = `acc-${act}`; renderBlockPanel(); return; }
  if (act === 'design') { accView = null; renderBlockPanel(); return; }
  accView = null;
  if (act === 'add') setAccordion((b) => { b.items.push({ title: 'New Item', description: ACCORDION_DESCRIPTION }); }, 'Item added');
  if (act === 'del') setAccordion((b) => { b.items.splice(n, 1); }, 'Item deleted');
  if (act === 'dup') setAccordion((b) => { b.items.splice(n + 1, 0, { ...b.items[n] }); }, 'Item duplicated');
});
// A description refits as it is typed, the field still focused (CAP-T12ACCDESC.json and CAP-T12ACCDESC2.json, read once each
// 900 ms after the last key; on each input, inferred). The typing is one undo step from before the first key (inferred: no
// undo was read) on the block it was typed in, kept with it: it settles at the change, at the field's focusout (typed back
// to the start fires no change), and before an undo or redo. A title refits as it is typed the same way (inferred from the
// description's reads; a title's typing is not read).
let accTyping = null;
const ACC_FIELD = '[data-content="accTitle"], [data-content="accDescription"]';
const accKey = (t) => (t.dataset.content === 'accTitle' ? 'title' : 'description');
function settleAccTyping() {
  const T = accTyping;
  accTyping = null;
  if (!T) return;
  // Typed back to its start: no step, and the rows that grew while typing don't count as grown for Escape.
  if (JSON.stringify(model) === T.before) { accGrew = T.grew; return; }
  commit(T.before, `Item ${T.key} changed`);
}
// Before an undo or redo the typing becomes its own step and the field lets go, so the panel redraws with the value undone.
function settleAccField() {
  const f = document.activeElement;
  if (accTyping && blockPanel.contains(f) && f.matches(ACC_FIELD)) f.blur();
  settleAccTyping();
}
blockPanel.addEventListener('focusin', (e) => { if (e.target.matches?.(ACC_FIELD)) settleAccTyping(); });
blockPanel.addEventListener('focusout', (e) => { if (e.target.matches?.(ACC_FIELD)) settleAccTyping(); });
blockPanel.addEventListener('input', (e) => {
  const t = e.target.closest(ACC_FIELD);
  if (!t || !sel) return;
  const n = Number(t.dataset.n), key = accKey(t), b = B(sel.sid, sel.bid);
  if (!b?.items?.[n]) return;
  if (accTyping?.bid !== sel.bid || accTyping.n !== n || accTyping.key !== key) { settleAccTyping(); accTyping = { sid: sel.sid, bid: sel.bid, n, key, before: JSON.stringify(model), grew: accGrew }; }
  const s = S(sel.sid), was = contentRows(b, measure(feEl(sel.sid)));
  b.items[n][key] = t.value;
  renderSectionDom(sel.sid);
  showAccordionItem(b);
  const L = lay(b), rows = L.area[2] - L.area[0], need = contentRows(b, measure(feEl(sel.sid)));
  if (rows !== need && !(need < was && need > rows)) { if (need > rows && accView?.startsWith('acc-item:')) accGrew = true; fitAccordion(b, s, need); }
});
blockPanel.addEventListener('change', (e) => {
  const t = e.target.closest(ACC_FIELD);
  if (t && accTyping && accKey(t) === accTyping.key) {
    // The typed block, even when a press on another block has already moved the selection.
    const T = accTyping, b = B(T.sid, T.bid);
    if (b?.items?.[T.n] && Number(t.dataset.n) === T.n) b.items[T.n][T.key] = t.value;
    t.blur(); settleAccTyping(); if (sel) renderBlockPanel(); return;
  }
  if (t && sel) {
    const n = Number(t.dataset.n), key = accKey(t), v = t.value;
    t.blur(); setAccordion((b) => { b.items[n][key] = v; }, `Item ${key} changed`); return;
  }
  const c = e.target.closest('input[data-acc-set]');
  if (!c || !sel) return;
  const k = c.dataset.accSet, keepOn = ['dividers', 'showFirst', 'showLast'].includes(k), on = c.checked;
  setAccordion((b) => { if (keepOn) { if (on) delete b[k]; else b[k] = false; } else if (on) b[k] = true; else delete b[k]; }, `${k} ${on ? 'on' : 'off'}`);
});

// A more button takes the value the choice stood for (parity/findings/ACCORDIONSTYLES.json), then
// its range writes the block and the row count follows; one undo step when the range is let go.
function accCustomFrom(b, k) {
  const pad = (v, t) => (Array.isArray(v) ? v : t(ACCORDION_PAD[v || 'M']));
  if (k === 'iconSize') return typeof b.iconSize === 'number' ? b.iconSize : ACCORDION_ICON[b.iconSize || 'S'];
  // From S (300px) the more range starts at its floor, 25 (CAP-T12READS-H.json).
  if (k === 'descWidth') return typeof b.descWidth === 'number' ? b.descWidth : b.descWidth === 'S' ? 25 : ACCORDION_WIDTH[b.descWidth || 'M'];
  if (k === 'dividerSize') return typeof b.dividerSize === 'number' ? b.dividerSize : ACCORDION_LINE[b.dividerSize || 'S'];
  if (k === 'iconThickness') return typeof b.iconThickness === 'number' ? b.iconThickness : ACCORDION_LINE[b.iconThickness || 'S'];
  if (k === 'descPad') return pad(b.descPad, (n) => [0, 0, n, 0]);
  return pad(b.rowPadding, (n) => [n, 0, n, 0]);
}
function writeAccValue(b, key, v) {
  const [k, i] = key.split(':');
  if (i == null) b[k] = v; else { b[k] = [...b[k]]; b[k][Number(i)] = v; }
}
let accRangeBefore = null;
blockPanel.addEventListener('input', (e) => {
  const r = e.target.closest('[data-acc-range]');
  if (!r || !sel) return;
  e.stopImmediatePropagation();
  accRangeBefore ??= JSON.stringify(model);
  const b = B(sel.sid, sel.bid);
  writeAccValue(b, r.dataset.accRange, Number(r.value));
  renderSectionDom(sel.sid);
  showAccordionItem(b);
  const f = blockPanel.querySelector(`[data-acc-field="${r.dataset.accRange}"]`);
  if (f) f.value = `${r.value}${r.dataset.unit}`;
}, true);
blockPanel.addEventListener('change', (e) => {
  const r = e.target.closest('[data-acc-range]'), f = e.target.closest('[data-acc-field]');
  if ((!r && !f) || !sel) return;
  e.stopImmediatePropagation();
  const before = accRangeBefore ?? JSON.stringify(model);
  accRangeBefore = null;
  const key = (r || f).dataset.accRange || f.dataset.accField;
  if (!r && !Number.isFinite(parseFloat(f.value))) return renderBlockPanel(); // a typed non-number puts the stored value back
  const v = r ? Number(r.value) : Math.max(Number(f.dataset.min), Math.min(Number(f.dataset.max), parseFloat(f.value)));
  setAccordion((b) => writeAccValue(b, key, v), `${key} ${v}`, before);
}, true);
// The reorder grip (CAP-ACCORDION2.json): a drag moves the item, the canvas follows, one undo step.
blockPanel.addEventListener('pointerdown', (e) => {
  const g = e.target.closest('.bp-acc-grip');
  if (!g || !sel || e.button) return;
  e.preventDefault();
  // A social row's grip moves a row of the site-wide list: same drag, not read on the oracle (T11.json).
  // A Scrolling item's grip the same, read (CAP-T12SCROLLLIST.json scroll8-a): the rows move while held, the block when let go.
  const social = g.classList.contains('bp-soc-grip'), ffRow = g.classList.contains('bp-ff-grip'), ffOpt = g.classList.contains('bp-ffo-grip'), scr = g.classList.contains('bp-scr-grip'), kind = social ? '.bp-soc-row' : ffRow ? '.bp-ff-row' : ffOpt ? '.bp-ffo-row' : scr ? '.bp-scr-row' : '.bp-acc-row';
  const row = g.closest(kind), rows = [...blockPanel.querySelectorAll(kind)], from = rows.indexOf(row), h = row.offsetHeight, y0 = e.clientY;
  let to = from;
  // Held (CAP-T12READS-H.json): the row waits in its new place at 0.4, the rows between make room, and a plain copy
  // follows the pointer; the canvas moves on release.
  const ghost = row.cloneNode(true), list = row.parentElement;
  ghost.classList.add('bp-row-ghost');
  if (getComputedStyle(list).position === 'static') list.style.position = 'relative';
  Object.assign(ghost.style, { top: `${row.offsetTop}px`, left: `${row.offsetLeft}px`, width: `${row.offsetWidth}px` });
  list.append(ghost);
  row.classList.add('is-moving');
  g.setPointerCapture(e.pointerId);
  const move = (ev) => {
    const dy = ev.clientY - y0;
    to = Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / h)));
    ghost.style.transform = `translateY(${dy}px)`;
    rows.forEach((r, n) => { r.style.transform = n === from ? `translateY(${(to - from) * h}px)` : n > from && n <= to ? `translateY(${-h}px)` : n < from && n >= to ? `translateY(${h}px)` : ''; });
  };
  const on = [[g, 'pointermove', move], [g, 'pointerup', up], [g, 'pointercancel', up], [window, 'keydown', up, true], [win, 'keydown', up, true]];
  function up(ev) { // a pointercancel or Escape puts the rows back: no move, no undo step, the panel stays open
    if (ev.type === 'keydown' && ev.key !== 'Escape') return;
    ghost.remove();
    for (const [o, t, f, c] of on) o.removeEventListener(t, f, !!c);
    if (ev.type === 'keydown') { ev.preventDefault(); ev.stopImmediatePropagation(); }
    if (ev.type !== 'pointerup' || to === from) { renderBlockPanel(); return; }
    moveListRow(kind, from, to);
  }
  for (const [o, t, f, c] of on) o.addEventListener(t, f, !!c);
});
// One reorder for a grip's drag and a row's Alt+Arrow: the list and the block change at once, one undo step.
function moveListRow(kind, from, to) {
  const mv = (l) => { const [it] = l.splice(from, 1); l.splice(to, 0, it); };
  if (kind === '.bp-soc-row') changeSocialList(mv, `Social link moved to ${to + 1}`);
  else if (kind === '.bp-ff-row' || kind === '.bp-ffo-row') setForm((b) => { if (kind === '.bp-ffo-row') moveOption(ffField(b), from, to); else mv(b.fields); }, `Field moved to ${to + 1}`);
  else if (kind === '.bp-scr-row') setScrolling((b) => { b.items = [...scrollItems(b)]; mv(b.items); }, `Item moved to ${to + 1}`);
  else setAccordion((b) => mv(b.items), `Item moved to ${to + 1}`);
}
// Keyboard alone (J14; ours, not read on the oracle): Alt+ArrowUp or Alt+ArrowDown on a row's button moves the row one
// place, as its grip's drag does; a row at either end stays, and the focus stays on the moved row's button.
const ROW_BUTTON = [['.bp-scr-row', '.bp-acc-name'], ['.bp-acc-row', '.bp-acc-name'], ['.bp-soc-row', '.bp-soc-go'], ['.bp-ff-row', '.bp-ff-go']];
blockPanel.addEventListener('keydown', (e) => {
  if (!sel || !e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
  const hit = ROW_BUTTON.find(([k, b]) => e.target.matches?.(`${k} ${b}`));
  if (!hit) return;
  e.preventDefault(); e.stopPropagation();
  const [kind, button] = hit, rows = [...blockPanel.querySelectorAll(`${kind}:not(.bp-row-ghost)`)], from = rows.indexOf(e.target.closest(kind));
  const to = from + (e.key === 'ArrowUp' ? -1 : 1);
  if (from < 0 || to < 0 || to >= rows.length) return;
  moveListRow(kind, from, to);
  blockPanel.querySelectorAll(`${kind}:not(.bp-row-ghost)`)[to]?.querySelector(button)?.focus();
});
// Icon, Title style and Description style (ACCORDIONSTYLES.json): the chosen row lies over the button.
blockPanel.addEventListener('click', (e) => {
  const m = e.target.closest('[data-acc-menu]');
  if (!m || !sel) return;
  if (shapeUi?.kind === 'accmenu' && shapeUi.key === m.dataset.accMenu) { closeShapePop(); return; }
  shapeUi = { kind: 'accmenu', key: m.dataset.accMenu, bid: sel.bid, custom: null, rect: m.getBoundingClientRect(), opener: m };
  renderShapePop();
});

// Image Alternate Filename and alt text, one undo step when the field is left; empty removes it.
blockPanel.addEventListener('change', (e) => {
  const f = e.target.closest('input[data-content="alt"], input[data-content="filename"], input[data-content^="poster"]');
  if (!f) return;
  e.stopImmediatePropagation();
  const key = f.dataset.content, v = f.value;
  f.blur();
  setButton((b) => { if (v) b[key] = v; else delete b[key]; }, key === 'alt' ? 'Image alt text changed' : key === 'filename' ? 'Alternate Filename changed' : `${f.getAttribute('aria-label')} changed`);
  renderBlockPanel();
}, true);
// No alt text: the note's buttons write words from the file name or the block's own, or mark it decoration, one undo step (alt-hint.js).
bindAltHint(blockPanel, (words) => { setButton((b) => { b.alt = words; }, 'Image alt text changed'); renderBlockPanel(); });
// A video's settings (VIDEOPLAYER.json): one undo step each. The file stays in this tab only: the
// browser's storage holds a few MB, so after a reload the block keeps its name but not its picture.
function setVideo(change, label, fit = false) {
  const b = sel && B(sel.sid, sel.bid);
  if (!b || b.type !== 'video') return;
  const before = JSON.stringify(model), was = codeHeight(b);
  b.video = { ...(b.video || {}) };
  change(b.video);
  if (!Object.keys(b.video).length) delete b.video;
  renderSectionDom(sel.sid);
  if (fit) fitRows(b, was); // an Aspect ratio takes whole rows by a Code block's rule (CAP-T7ORDER.json)
  commit(before, label);
  renderBlockPanel();
}
blockPanel.addEventListener('click', (e) => {
  if (!sel) return;
  const t = e.target.closest('[data-video-toggle]');
  if (t) { const k = t.dataset.videoToggle; setVideo((v) => { if (v[k] === false) delete v[k]; else v[k] = false; }, `Video ${k}`); return; }
  const a = e.target.closest('[data-video-act]');
  if (!a) return;
  if (a.dataset.videoAct === 'add') blockPanel.querySelector('[data-video-file]').click();
  else if (a.dataset.videoAct === 'thumb') blockPanel.querySelector('[data-video-thumb-file]').click();
  else if (a.dataset.videoAct === 'frame') {
    // Pick a frame (video-frame.js): the chosen frame becomes the Custom thumbnail, one undo step.
    const host = blockPanel.querySelector('[data-video-frame-host]');
    if (!host || host.firstChild) return;
    openFrameView(host, B(sel.sid, sel.bid)?.video?.src, {
      onUse: (frame) => setVideo((v) => { v.thumbSrc = frame.src; }, 'Video thumbnail'),
      onFail: () => { fail('Could not read a frame'); updateUi(); },
    });
  }
  else setVideo((v) => { for (const k of ['src', 'name', 'length', 'size', 'natural', 'aspect', 'autoPlay', 'loop', 'muted', 'controls', 'start', 'end', 'startRate', 'endScreen', 'endLabel', 'endHref']) delete v[k]; }, 'Video removed');
});
blockPanel.addEventListener('change', async (e) => {
  if (!sel) return;
  const s = e.target.closest('[data-video]');
  if (s) {
    e.stopImmediatePropagation();
    const k = s.dataset.video;
    setVideo((v) => { if (k === 'thumb') { if (s.checked) v.thumb = true; else { delete v.thumb; delete v.thumbSrc; } } else v[k] = s.value; }, `Video ${k}`, k === 'aspect');
    return;
  }
  const tf = e.target.closest('input[data-video-thumb-file]');
  if (tf) {
    e.stopImmediatePropagation();
    if (!tf.files[0]) return;
    if (tf.files[0].size > 20 * 1024 * 1024) { tf.value = ''; fail('That picture is over 20 MB'); updateUi(); return; }
    const pic = await readPicture(tf.files[0]).catch(() => null);
    if (!pic) { tf.value = ''; fail('That file is not a picture'); updateUi(); return; }
    setVideo((v) => { v.thumbSrc = pic.src; }, 'Video thumbnail');
    return;
  }
  const f = e.target.closest('input[data-video-file]');
  if (!f) return;
  e.stopImmediatePropagation();
  const file = f.files[0];
  if (!file) return;
  if (!file.type.startsWith('video/')) { fail('That file is not a video'); updateUi(); return; }
  const src = keepClip(URL.createObjectURL(file)); // this tab's own clip (video-lost.js)
  const probe = document.createElement('video');
  probe.src = src;
  const meta = await new Promise((res) => { probe.onloadedmetadata = () => res(true); probe.onerror = () => res(false); });
  if (!meta) { URL.revokeObjectURL(src); fail('That video cannot be played here'); updateUi(); return; }
  // A recorded clip can say its length is Infinity until the end is sought; a second at most.
  if (!Number.isFinite(probe.duration)) await new Promise((res) => { probe.ondurationchange = () => Number.isFinite(probe.duration) && res(); setTimeout(res, 1000); probe.currentTime = 1e9; });
  setVideo((v) => { v.src = src; v.name = file.name; v.length = clipLength(probe.duration); v.size = file.size; v.natural = probe.videoWidth / probe.videoHeight || undefined; if (!v.natural) delete v.natural; delete v.start; delete v.end; }, 'Video added');
}, true);
// Start at and End at (video-trim.js): one undo step each; a new clip starts whole.
bindTrimRows(blockPanel, () => sel && B(sel.sid, sel.bid)?.video, (change, label) => setVideo(change, label), () => sel && blockEl(sel.bid)?.querySelector('video'));
// A clip stored before its length was read shows it once the preview's metadata loads; nothing is stored.
blockPanel.addEventListener('loadedmetadata', (e) => {
  const meta = e.target.closest?.('.bp-vid')?.querySelector('[data-video-len-pending]');
  const v = sel && B(sel.sid, sel.bid)?.video;
  if (meta && v && Number.isFinite(e.target.duration)) meta.textContent = clipMeta(v, clipLength(e.target.duration));
}, true);
// The Image panel's picture line: pixel size from the loaded thumbnail, file size from the stored picture.
// A data URL counts its own bytes; any other address is read once, and without it the line has the pixels only.
blockPanel.addEventListener('load', async (e) => {
  const img = e.target, line = img.closest?.('.bp-pic')?.querySelector('[data-pic-size]');
  if (!line || !img.matches('.bp-pic-img')) return;
  const src = img.getAttribute('src') || '';
  const type = /^data:([^;,]+)/i.exec(src)?.[1]?.toLowerCase();
  line.textContent = ` · ${picSize(img.naturalWidth, img.naturalHeight, dataUrlBytes(src), type)}`;
  if (src.startsWith('data:')) return;
  const file = await fetch(src).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
  if (file?.size && line.isConnected && img.getAttribute('src') === src) line.textContent = ` · ${picSize(img.naturalWidth, img.naturalHeight, file.size, file.type)}`;
}, true);
// Image Replace and Remove: one undo step each. Download changes nothing.
blockPanel.addEventListener('click', (e) => {
  const a = e.target.closest('[data-image-act]');
  if (!a || !sel) return;
  if (a.dataset.imageAct === 'replace') { blockPanel.querySelector('[data-image-file]').click(); return; }
  if (a.dataset.imageAct === 'edit') {
    if (shapeUi?.kind === 'editmenu') { closeShapePop(); return; }
    // The opener lets the keys in (popup-keys.js): Enter or ArrowDown on Edit puts the focus on the menu's first item, the
    // arrows stay in the menu, and Escape or Tab closes it with the focus back on Edit. Before, the focus stayed on Edit and
    // an ArrowDown fell through to the canvas and moved the picture a row.
    shapeUi = { kind: 'editmenu', key: 'edit', bid: sel.bid, custom: null, rect: a.getBoundingClientRect(), opener: a };
    renderShapePop();
    return;
  }
  if (a.dataset.imageAct === 'download') { const b = B(sel.sid, sel.bid); downloadPicture(b?.src, b?.filename).then((name) => { (name ? note : fail)(name ? `Downloaded ${name}` : 'That picture could not be read'); updateUi(); }); return; }
  setButton((b) => { delete b.src; delete b.aspect; delete b.tint; b.empty = true; }, 'Image removed');
  renderBlockPanel();
});
blockPanel.addEventListener('change', async (e) => {
  const f = e.target.closest('input[data-image-file]');
  if (!f || !sel) return;
  e.stopImmediatePropagation();
  const file = f.files[0];
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) { f.value = ''; fail('That picture is over 20 MB'); updateUi(); return; }
  const pic = await readPicture(file).catch(() => null);
  if (!pic) { f.value = ''; fail('That file is not a picture'); updateUi(); return; }
  setButton((b) => { b.src = pic.src; b.aspect = pic.aspect; b.filename = file.name; keepTint(b, 'tint', pic.tint); delete b.empty; }, 'Image replaced');
  renderBlockPanel();
}, true);
// The editor saves to the browser, which holds only a few MB: a picture is kept at most 1600px wide or tall.
async function readPicture(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return { src: c.toDataURL('image/webp', 0.85), aspect: bmp.width / bmp.height, tint: tintOf(bmp) }; // its main colour (image-tint.js)
}
// Keys typed in a panel field stay in the field: a Backspace there must not remove the block.
// Cmd+Z in a transform field with nothing typed in it is the page's: the last step goes and the focus stays (CAP-T15CHEAP.json).
// Cmd+Z in an Animation field is the page's undo even with typing not yet taken: the typing goes, the last change is undone,
// and the field keeps the focus (CAP-T15FIELDS3.json, read twice). In a Design field too, but the typing stays in the field,
// not taken, with the focus and the caret at its end; a second Cmd+Z undoes the step before (CAP-T15FIELDENDS.json, two runs).
// Not read, so left to the field: Cmd+Shift+Z in a Design field with typing not yet taken, and Cmd+Z there with nothing to undo.
// A Scrolling block's range keeps the focus after a press or a key (CAP-T12WAVEKEYS.json), and Cmd+Z and Cmd+Shift+Z
// there are the page's and leave it the focus (CAP-T12KEYJOIN.json M and N, two runs each, Wave Intensity on the desktop;
// CAP-T12RANGEUNDO.json S, T and P, two runs each, Item Spacing, Text Size's range and Wave Intensity in the phone view). So does the Thickness range (CAP-T12THICKJOIN.json, a Text).
const pageUndoIn = (e) => (e.metaKey || e.ctrlKey) && e.code === 'KeyZ' && (e.target.matches('input[data-afield], input[type="range"][data-scr-range], input[type="range"][data-design="strokePx"]')
  || (e.target.matches('input[type="text"][data-design]') && (e.target.value === e.target.defaultValue || (!e.shiftKey && undoStack.length > 0))));
// The typing kept through an undo is taken by Enter or the blur, as typing is; inferred, not read.
const keptField = (e) => {
  if (!e.target.dataset?.kept) return;
  delete e.target.dataset.kept;
  if (e.target.value !== e.target.defaultValue) e.target.dispatchEvent(new Event('change', { bubbles: true }));
};
blockPanel.addEventListener('input', (e) => { if (e.target.dataset?.kept) delete e.target.dataset.kept; });
blockPanel.addEventListener('focusout', keptField);
blockPanel.addEventListener('keydown', (e) => {
  if (pageUndoIn(e) && e.target.matches('input[data-afield]')) e.target.value = e.target.defaultValue;
  if (e.key === 'Enter') keptField(e);
  if (e.key !== 'Escape' && e.target.matches('input, textarea, select, [contenteditable]') && !pageUndoIn(e)) e.stopPropagation();
});
blockPanel.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input[data-content], input[data-hot], input[data-compare]')) e.target.dispatchEvent(new Event('change', { bubbles: true })); });

const linkPop = $('link-popover');
// A run of typing in an Email or Phone field on a button is one undo step, up to CC, BCC or the
// close (parity/findings/LINKMENU.json).
let linkStep = null;
let linkEmptyTimer;
function flushLinkStep() {
  if (linkStep === null) return;
  const was = linkStep;
  linkStep = null;
  commit(was, 'Link set');
}
// A form's Message box and its bar (form-message.js). Link opens under its button, 6 below (FORMFIELDS.json).
// The bar draws its buttons again after the Link press (form-message.js draw), so the editor is placed by the bar's Link
// button as it is now, not the one pressed: placed again once the page list loads (placeLinkPop), a detached button reads
// 0,0 and put the editor at the window's top left corner.
const formMessage = messageBox({ panel: blockPanel, bar: $('msg-bar'), stage, linkPop, openLink: (btn, target) => openLinkPopover(B(sel.sid, sel.bid), (st) => { const r = ($('msg-bar').querySelector('[data-fmt="link"]') || btn).getBoundingClientRect(); return { left: r.left + r.width / 2 - 164 - st.left, top: r.bottom + 6 - st.top, above: r.top - 6 - st.top }; }, target) });
function closeLinkPopover() {
  if (linkPop.hidden) return;
  clearTimeout(linkEmptyTimer);
  linkPop.hidden = true;
  markLinkBar();
  { const b = sel && B(sel.sid, sel.bid); showHeldLink(blockPanel, b?.type === 'scrolling' && b.id === linkPop.dataset.bid ? b.href : null, siteLinkGroups()); }
  // The box, an Email and a Phone reach a text link only now (parity/findings/CAP-LINK.json, LINKBOX.json, LINKMENU.json).
  const t = linkTarget;
  linkTarget = null;
  flushLinkStep();
  if (t?.markdown) t.done();
  if (t?.summary) return;
  if (!t) {
    // What is typed counts without Enter too (LINKMENU.json).
    const v = linkPop.dataset.kind === 'url' ? linkValue(linkPop.querySelector('.lk-input').value) : '';
    const was = sel?.bid === linkPop.dataset.bid ? B(sel.sid, sel.bid) : null;
    if (v && was && v !== was.href) setLinkOnButton(v, linkPop.querySelector('.lk-box').checked);
    // Clear takes the link at the close, by Escape or a press away, and the box is on when it opens again (CAP-E7REOPEN2.json, CAP-E7REOPEN3.json).
    else if (!v && linkPop.dataset.cleared) {
      const x = B(linkSid, linkPop.dataset.bid);
      if (x?.href) { const before = JSON.stringify(model); delete x.href; x.newTab = true; renderSectionDom(linkSid); commit(before, 'Link removed'); }
    }
    return;
  }
  if (linkPop.dataset.kind !== 'url') t.apply(linkFormHref());
  else {
    const v = linkValue(linkPop.querySelector('.lk-input').value);
    if (v ? v !== t.href : t.switched) t.apply(v);
    t.setNewTab(linkPop.querySelector('.lk-box').checked);
  }
  t.after?.();
}
// While Attach link's editor is open on a Scrolling block, its Link row still reads Attach link (scrolling-panel.js).
// Read only on an opening on no link yet; opened by Edit on a link it has, the row shows the link as before.
function scrollLinkHeld(b) { return !linkPop.hidden && !linkTarget && !!linkPop.dataset.fresh && linkPop.dataset.bid === b.id; }
function siteLinkGroups() {
  return [{ name: 'This page', pages: sectionAnchors(model.sections) }, ...pageLinkGroups(pageRoutes(), model.header?.nav || [])];
}
function onLinkAction(act, el) {
  const b = B(sel.sid, sel.bid);
  // A form's redirect (FORMFIELDS.json, postSubmit), and Newsletter's: the same link menu, read as far as its list.
  if (b.type === 'form' || b.standin === 'newsletter') {
    const href = postOf(b).href;
    if (act === 'copy') { navigator.clipboard?.writeText(href).catch(() => {}); note('Link copied'); updateUi(); return; }
    if (act === 'remove') { closeLinkPopover(); setPost('href', '', 'Link removed'); return; }
    const panelBox = blockPanel.getBoundingClientRect(), box = el.getBoundingClientRect();
    openLinkPopover(b, (st, height) => linkPopoverPosition(panelBox, box, st, height), { href, newTab: !!postOf(b).newTab, apply: (v) => setPost('href', v, v ? 'Link set' : 'Link removed'), setNewTab: (on) => { if (on !== !!postOf(B(sel.sid, sel.bid)).newTab) setPost('newTab', on, 'Link new tab'); } }, false, el);
    return;
  }
  // In the toolbar's box, Copy reads Link Copied for a while and the focus stays on the row; Remove Link turns the box
  // into the empty editor, its field focused and the pages listed (CAP-E7BOX.json, CAP-E7BOX2.json: Link Copied at 0.8 s,
  // Copy again by 3 s; 2 s is inferred between them).
  if (act === 'copy') {
    navigator.clipboard?.writeText(b.href || '').catch(() => {}); note('Link copied');
    if (el?.dataset.linkBox === 'copy') { el.textContent = 'Link Copied'; setTimeout(() => { if (el.isConnected) el.textContent = 'Copy'; }, 2000); return; }
    updateUi(); return;
  }
  if (act === 'remove' && el?.dataset.linkBox === 'remove') {
    setButton((x) => { delete x.href; delete x.newTab; }, 'Link removed');
    linkPop.hidden = false; linkPop.classList.remove('is-box', 'tip-held');
    drawLinkPop('url', '', false); showLinkList(true); linkPop.querySelector('.lk-input')?.focus(); markLinkBar();
    return;
  }
  if (act === 'remove') { closeLinkPopover(); setButton((x) => { delete x.href; delete x.newTab; }, 'Link removed'); return; }
  // open or edit: the panel is redrawn while the editor is open, so the place is read once.
  const panelBox = blockPanel.getBoundingClientRect(), box = el.getBoundingClientRect();
  // Attach link on a Scrolling block with no link is an undo step of its own that changes nothing seen: after a page pick,
  // the first Cmd+Z or Undo takes the pick, the next leaves the block as it is, the third takes the block; with nothing
  // picked, the first leaves it and the second takes it (CAP-T12LINKZ.json Z8, Z9, Z12, R1 and R2 alike).
  if (act === 'open' && b.type === 'scrolling' && !b.href) commit(JSON.stringify(model), 'Link opened', true);
  openLinkPopover(b, (st, height) => linkPopoverPosition(panelBox, box, st, height), null, false, el);
}
// What Enter or a page applies to: the selected button (default) or a saved text range.
let linkTarget = null;
let linkPlace = null;
let linkFromBar = false;
let linkBack = null; // the block panel's control that opened it, for the focus on a close by key (linkOpener)
let linkSid = null;
let linkBarClosed = false;
// The site's other pages, read again on each opening, for 'Used on this site' (link-used.js); this page is the model itself.
let linkOthers = [];
// Which opening's read is the latest, the address the list leaves out, and whether the list is meant to show.
let linkOthersRun = 0, linkUsedHref = '', linkListOn = false;
// The other pages came in after the list was drawn: draw the list again with their addresses, the field and filter kept.
function redrawLinkList() {
  const list = linkPop.querySelector('.lk-pages'), input = linkPop.querySelector('.lk-input');
  if (!list || !input || linkPop.dataset.kind !== 'url' || (activeOption(input, list) && !list.dataset.offered)) return;
  const fresh = document.createElement('div');
  fresh.innerHTML = linkPopoverHtml(linkUsedHref, [...siteLinkGroups(), usedLinks([model, ...linkOthers], linkUsedHref)], false, 'url');
  list.replaceWith(fresh.querySelector('.lk-pages'));
  showLinkList(linkListOn);
  placeLinkPop(); // the list may be longer now
}
// The oracle's place, unless the editor or its list would run past the window's bottom (fitLinkPop): then above its control,
// or as far up as it must; the list ends 8px inside the window, or 7px over the control, and scrolls (linkBound).
// It is placed for its whole list, every page shown, so typing, a page picked or no match does not move it.
let linkBound = null;
function placeLinkPop() {
  const st = stage.getBoundingClientRect(), list = linkPop.querySelector('.lk-pages');
  if (list) list.style.maxHeight = '';
  const p = linkPlace(st, linkPop.offsetHeight), max = Math.min(st.bottom, innerHeight) - st.top - 8;
  const reach = Math.max(linkPop.offsetHeight, list ? wholeListReach(list) : 0);
  const f = fitLinkPop({ top: p.top, reach, above: p.above, min: 8, max });
  linkPop.style.left = `${p.left}px`; linkPop.style.top = `${f.top}px`;
  linkBound = f.flipped ? p.above : max;
  fitLinkList();
}
function wholeListReach(list) {
  const shut = [list, ...list.querySelectorAll('.lk-set, .lk-page')].filter((e) => e.hidden);
  for (const e of shut) e.hidden = false;
  const reach = list.offsetTop + list.offsetHeight;
  for (const e of shut) e.hidden = true;
  return reach;
}
function fitLinkList() {
  const list = linkPop.querySelector('.lk-pages');
  if (!list || linkBound == null) return;
  list.style.maxHeight = '';
  const room = linkBound - linkPop.offsetTop - list.offsetTop;
  if (!list.hidden && list.offsetHeight > room) list.style.maxHeight = `${Math.max(61, room)}px`;
}
// The field holds the focus on URL, the pill on Email and Phone (LINKMENU.json).
function drawLinkPop(kind, href, newTab) {
  delete linkPop.dataset.cleared;
  delete linkPop.dataset.picked;
  linkPop.dataset.kind = kind;
  linkUsedHref = href;
  linkPop.innerHTML = linkPopoverHtml(href, [...siteLinkGroups(), usedLinks([model, ...linkOthers], href)], newTab, kind);
  placeLinkPop();
  if (kind === 'url') { showLinkList(true); linkPop.querySelector('.lk-input').focus(); }
  else linkPop.querySelector('.lk-pill').focus();
}
// The box: a page opens with Edit in focus and its tip showing until the mouse moves, anything else with the row in focus
// and, on a typed link cut short, a tip only under the mouse (CAP-E7REOPEN2.json to CAP-E7REOPEN4.json).
function drawLinkBox(b) {
  delete linkPop.dataset.cleared;
  delete linkPop.dataset.picked;
  linkPop.dataset.kind = 'box';
  linkPop.classList.add('is-box');
  linkPop.innerHTML = linkBoxHtml(b.href, siteLinkGroups(), location.origin);
  placeLinkPop();
  const name = linkPop.querySelector('.lk-box-name');
  if (!linkPop.querySelector('.lk-tip[data-page]') && name.scrollWidth <= name.clientWidth) linkPop.querySelector('.lk-tip')?.remove();
  if (linkPop.querySelector('.lk-tip[data-page]')) {
    linkPop.querySelector('[data-link-box="edit"]').focus();
    linkPop.classList.add('tip-held');
    document.addEventListener('pointermove', () => linkPop.classList.remove('tip-held'), { once: true });
  } else linkPop.querySelector('.lk-box-row').focus();
}
// Closing by a key hands the focus back to the toolbar's button, the block still selected (CAP-E7REOPEN2.json).
// The toolbar's button stays lit while its editor is open, with no tip (CAP-E7REOPEN2.json).
function markLinkBar() {
  toolbar.querySelector('[data-tb="link"]')?.classList.toggle('tb-open', !linkPop.hidden && linkFromBar);
  // Pin, Link and a Button's style button say whether their popover or menu is open.
  const open = barPopover();
  for (const k of ['pin', 'link', 'primary']) toolbar.querySelector(`[data-tb="${k}"]`)?.setAttribute('aria-expanded', String(open === k));
}
// Which toolbar popover is open: 'pin', 'link' (the editor opened from the bar), 'primary' (the button style menu) or null.
function barPopover() { return !$('pin-popover').hidden ? 'pin' : !linkPop.hidden && linkFromBar ? 'link' : !$('button-style-menu').hidden ? 'primary' : null; }
// From the block panel the focus goes back to the control that opened it, as it does to the toolbar's button (linkOpener).
function closeLinkToBar() {
  const back = linkFromBar, from = linkBack;
  closeLinkPopover();
  if (back) document.querySelector('#block-toolbar [data-tb="link"]')?.focus();
  else if (from && !blockPanel.hidden) linkOpener(blockPanel, from)?.focus();
}
function openLinkPopover(b, place, target = null, fromBar = false, back = null) {
  closeLinkPopover();
  const run = ++linkOthersRun;
  loadOtherPages(page, async (name) => (name ? pageStart(name) : demoModel())).then((list) => {
    linkOthers = list;
    if (run === linkOthersRun && !linkPop.hidden) redrawLinkList();
  }, () => {});
  linkTarget = target;
  linkPlace = place;
  linkFromBar = fromBar;
  linkBack = back;
  linkSid = sel?.sid;
  linkPop.classList.toggle('is-md', !!target?.markdown || !!target?.atClose);
  linkPop.classList.remove('is-summary', 'is-box', 'tip-held');
  linkPop.dataset.bid = b.id;
  // An opening on no link yet (Attach link): only a page pick there makes a press on Undo just close it (CAP-T12LINKUNDO.json).
  if (target ? target.href : b.href) delete linkPop.dataset.fresh; else linkPop.dataset.fresh = '1';
  // Untouched since that opening: nothing typed, no other kind, no step taken (scrollLinkEmpty, Escape).
  if (linkPop.dataset.fresh) { linkPop.dataset.untouched = '1'; linkFreshAt = undoStepNow(); } else delete linkPop.dataset.untouched;
  linkPop.hidden = false;
  if (fromBar) { markLinkBar(); setTbTip(null); }
  if (fromBar && (b.type === 'button' || b.type === 'stack') && b.href) { drawLinkBox(b); return; } // a linked Stack opens the same box (CAP-E7BOX2.json)
  const href = target ? target.href : b.href;
  drawLinkPop(linkKind(href), href, target ? target.newTab : !!b.newTab);
}
// The list follows the field: the pages whose name or path holds what is typed (CAP-E7NAMES.json).
function showLinkList(on) {
  const input = linkPop.querySelector('.lk-input');
  if (!input) return;
  linkListOn = on;
  const query = input.value.trim(), v = query.toLowerCase();
  for (const pg of linkPop.querySelectorAll('.lk-page')) pg.hidden = !!v && !pg.getAttribute('aria-label').toLowerCase().includes(v);
  for (const set of linkPop.querySelectorAll('.lk-set')) set.hidden = !set.querySelector('.lk-page:not([hidden])');
  const list = linkPop.querySelector('.lk-pages');
  list.hidden = !on || !linkPop.querySelector('.lk-set:not([hidden])');
  const empty = linkPop.querySelector('.lk-empty');
  // Nothing matches: one line says where Enter would take the link (link-kinds.js linkSays).
  const message = on && query && list.hidden ? linkSays(query, [...linkPop.querySelectorAll('.lk-page')].map((pg) => pg.dataset.href)) : '';
  clearTimeout(linkEmptyTimer);
  const updateStatus = () => {
    if (linkPop.hidden || !linkPop.contains(empty) || empty.textContent === message) return;
    empty.textContent = message;
    placeLinkPop();
  };
  if (message) linkEmptyTimer = setTimeout(updateStatus, 300);
  else updateStatus();
  fitLinkList();
  syncSuggest(input, list);
  offerPage(input, list, v);
}
// A lone word that names a page offers that page first: it is the active row, and Enter takes it rather than writing
// the word as an address that leads nowhere (bakery for Our Bakery). Its name or path counts before its other words.
// Ours, not read on the oracle (parity/items.json E7).
function offerPage(input, list, v) {
  delete list.dataset.offered;
  if (list.hidden || !loneWord(v)) return;
  const rank = (pg) => {
    const name = (pg.querySelector('span')?.textContent || '').toLowerCase(), path = pg.dataset.href.replace(/^[/#]/, '').toLowerCase();
    if (name === v || path === v || path === v.replace(/\s+/g, '-')) return 0;
    if (name.startsWith(v) || path.startsWith(v)) return 1;
    return name.split(/\s+/).some((w) => w.startsWith(v)) ? 2 : 3;
  };
  const best = [...list.querySelectorAll('.lk-page:not([hidden])')].filter((pg) => /^[/#]/.test(pg.dataset.href) && !pg.closest('[hidden]'))
    .map((pg, i) => [rank(pg), i, pg]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]?.[2];
  if (!best) return;
  for (let n = list.querySelectorAll('.lk-page').length; n > 0 && activeOption(input, list) !== best; n--) moveActive(input, list, 1);
  list.dataset.offered = '1';
}
// A page from the list, by a press or by Enter on the one the arrow keys reached.
function pickPage(href) {
  applyLink(href);
  if (linkPop.dataset.fresh) { linkPop.dataset.picked = href; linkPickedAt = undoStepNow(); }
}
// Enter or a page sets the link; the editor stays open, field focused, list gone (LINKBOX.json).
function setLinkOnButton(v, newTab) {
  setButton((b) => { if (v) { b.href = v; if (newTab) b.newTab = true; } else { delete b.href; delete b.newTab; } }, v ? 'Link set' : 'Link removed');
}
function applyLink(href) {
  const v = linkValue(href);
  const input = linkPop.querySelector('.lk-input');
  input.value = v;
  showLinkList(false);
  if (linkTarget?.markdown || linkTarget?.atClose) { input.focus(); return; } // written on Enter or a press away (CAP-T10MD5.json); a form's message on a press away
  if (linkTarget) { linkTarget.apply(v); linkTarget.href = v; }
  else setLinkOnButton(v, linkPop.querySelector('.lk-box').checked);
  input.focus();
}
// The form's link, as the oracle writes it on every key (LINKMENU.json).
function linkFormHref() {
  const v = (f) => linkPop.querySelector(`[data-f="${f}"]`).value;
  if (linkPop.dataset.kind === 'email') return mailHref({ to: v('to'), cc: v('cc'), bcc: v('bcc'), subject: v('subject'), body: v('body') });
  if (linkPop.dataset.kind === 'copy') return copyHref(v('copy'), v('after'));
  if (linkPop.dataset.kind === 'event') return eventFormHref(linkPop);
  return phoneHref(v('phone'), linkPop.querySelector('.lk-radio[aria-checked="true"]').dataset.mode);
}
// On a button the link follows the form; on text it waits for the close.
function liveLink(change) {
  if (linkTarget || !sel) return;
  const b = B(sel.sid, sel.bid);
  if (!b) return;
  if (linkStep === null) linkStep = JSON.stringify(model);
  change(b);
  renderSectionDom(sel.sid);
  renderBlockPanel();
}
function writeLinkForm() {
  const v = linkFormHref();
  liveLink((b) => { if (v) b.href = v; else delete b.href; delete b.newTab; });
}
// The kind menu opens over the page list, which closes (LINKMENU.json).
function openLinkMenu() {
  linkPop.querySelector('.lk-menu').hidden = false;
  linkPop.querySelector('.lk-pill').setAttribute('aria-expanded', 'true');
  showLinkList(false);
}
// Another kind starts empty. Back on URL the box is on, and a link that was there leaves target
// behind it (LINKMENU.json).
function switchLinkKind(kind) {
  linkPop.querySelector('.lk-menu').hidden = true;
  if (kind === linkPop.dataset.kind) return;
  delete linkPop.dataset.untouched;
  const hadLink = !linkTarget && !!B(sel.sid, sel.bid)?.href;
  drawLinkPop(kind, '', kind === 'url');
  if (linkTarget) linkTarget.switched = true;
  liveLink((b) => { delete b.href; if (kind === 'url' && hadLink) b.newTab = true; else delete b.newTab; });
}
linkPop.addEventListener('input', (e) => {
  delete linkPop.dataset.untouched;
  if (e.target.matches('.lk-input')) { delete linkPop.dataset.cleared; delete linkPop.dataset.picked; showLinkList(true); }
  const f = e.target.closest('[data-f]');
  if (!f) return;
  if (f.dataset.f === 'phone') f.value = phoneDigits(f.value);
  else { const x = f.parentElement.querySelector('.lk-clear'); if (x) x.hidden = !f.value; }
  writeLinkForm();
});
// Tab goes round the box: Edit, Copy, Remove Link, the row (CAP-E7REOPEN2.json). Its keys stay out of the page's.
function onLinkBoxKey(e) {
  if (e.key === 'Tab') {
    const all = [...linkPop.querySelectorAll('button')], at = all.indexOf(document.activeElement);
    if (e.shiftKey ? at === 0 : at === all.length - 1) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
  }
  if (e.key !== 'Escape' && !e.metaKey && !e.ctrlKey) e.stopPropagation();
}
linkPop.addEventListener('keydown', (e) => {
  if (linkPop.classList.contains('is-box')) onLinkBoxKey(e);
  if (onLinkMenuKey(e, linkPop, { open: openLinkMenu, pick: switchLinkKind })) return;
  // ArrowDown and ArrowUp walk the page list, opening it if it was closed; Enter then picks the page.
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.matches('.lk-input') && !e.altKey && !e.metaKey) {
    e.preventDefault(); e.stopPropagation();
    const list = linkPop.querySelector('.lk-pages');
    if (list.hidden) showLinkList(true);
    if (!list.hidden) { moveActive(e.target, list, e.key === 'ArrowDown' ? 1 : -1); delete list.dataset.offered; }
  }
  const active = e.key === 'Enter' && e.target.matches('.lk-input') && !linkPop.querySelector('.lk-pages').hidden && activeOption(e.target, linkPop.querySelector('.lk-pages'));
  if (active) { e.preventDefault(); pickPage(active.dataset.href); return; }
  if (e.key === 'Enter' && e.target.matches('.lk-input')) {
    e.preventDefault();
    if (linkTarget?.markdown) { e.target.value = linkValue(e.target.value); closeLinkPopover(); }
    else {
      applyLink(e.target.value);
      // An address that is no page closes the editor on a button (CAP-E7REOPEN2.json); a page leaves it open (LINKBOX.json).
      const v = e.target.value;
      if (!linkTarget && v && !siteLinkGroups().some((g) => g.pages.some((p) => p.href === v))) closeLinkToBar();
    }
  }
  // Enter stays in the form on Email, closes on a number, and an empty Phone goes back to URL.
  if (e.key === 'Enter' && e.target.matches('input[data-f]')) {
    e.preventDefault();
    if (e.target.dataset.f === 'phone') { if (e.target.value) closeLinkToBar(); else switchLinkKind('url'); }
  }
  // With the list showing, Escape takes the list; the next one closes the editor (LINKMENU.json).
  if (e.key === 'Escape') {
    e.stopPropagation();
    // On a Markdown block Escape drops what is in the field, closes the panel and lets the block go (CAP-T10MD4.json).
    if (linkTarget?.markdown) { const t = linkTarget; linkTarget = null; linkPop.hidden = true; t.done(); if (codeModal.hidden) { designOpen = null; select(null); } return; }
    // A Scrolling block's link editor stays open on Escape, once or twice, its field focused with the link in it
    // (CAP-T12LINKESC.json R3, CAP-T12SCROLLLIST.json scroll10-a, and two more sessions alike, each after a page pick on
    // Attach link). Only that state is kept: a URL link, the page picked in this opening (scrollLinkShown), no list or kind menu
    // showing. Everything else closes as before (not read: a link typed, Email or Phone, the kind menu).
    // Cmd+Z on the pick keeps it so: the field still shows the page, and Escape, once and twice, leaves the editor open
    // (CAP-T12LINKZ.json Z3, R1 and R2 alike). So does Attach link untouched since it opened (scrollLinkEmpty):
    // the first Escape takes the list, the next ones leave the editor open on its empty field (Z10 R1 and R2, Z13 J1).
    const list = linkPop.querySelector('.lk-pages:not([hidden])');
    if (!list && !linkTarget && linkPop.dataset.kind === 'url' && linkPop.querySelector('.lk-menu')?.hidden !== false && (scrollLinkShown() || scrollLinkEmpty())) { linkPop.querySelector('.lk-input')?.focus(); return; }
    if (!linkPop.dataset.cleared && list) showLinkList(false);
    else closeLinkToBar();
  }
});
linkPop.addEventListener('mousedown', (e) => {
  if (e.target.closest('button')) e.preventDefault();
  if (e.target.matches('.lk-input')) showLinkList(true);
});
linkPop.addEventListener('click', (e) => {
  const boxAct = e.target.closest('[data-link-box]');
  if (boxAct) {
    const act = boxAct.dataset.linkBox;
    if (act === 'edit') {
      const b = B(sel.sid, sel.bid);
      linkPop.classList.remove('is-box', 'tip-held');
      drawLinkPop(linkKind(b.href), b.href, !!b.newTab);
      showLinkList(false);
    } else onLinkAction(act, boxAct);
    return;
  }
  // A press on the box's row opens the link in a new tab (CAP-E7BOX2.json, read from the browser's tabs). Inferred for an email or a number; a Copy text has no page.
  if (e.target.closest('.lk-box-row')) { const b = B(sel.sid, sel.bid); if (b?.href && linkKind(b.href) !== 'copy' && opensOut(b.href)) window.open(b.href, '_blank', 'noopener'); return; }
  const mdAct = e.target.closest('[data-md-link]');
  if (mdAct) {
    const t = linkTarget, act = mdAct.dataset.mdLink;
    if (act === 'copy') { navigator.clipboard?.writeText(t.href).catch(() => {}); note('Link copied'); updateUi(); return; }
    if (act === 'remove') { t.remove(); closeLinkPopover(); return; }
    t.summary = false;
    linkPop.classList.remove('is-summary');
    drawLinkPop(linkKind(t.href), t.href, false);
    return;
  }
  const menu = linkPop.querySelector('.lk-menu');
  const pill = e.target.closest('.lk-pill');
  if (pill && menu.hidden) { openLinkMenu(); return; }
  menu.hidden = true;
  linkPop.querySelector('.lk-pill').setAttribute('aria-expanded', 'false');
  if (pill) return;
  // Learn more opens the oracle's help article in a new tab, and the editor closes. Ours has no such page.
  if (e.target.closest('.lk-learn')) { closeLinkPopover(); return; }
  const kind = e.target.closest('.lk-kind');
  if (kind) { if (!kind.disabled) switchLinkKind(kind.dataset.kind); return; }
  const pg = e.target.closest('.lk-page');
  if (pg) { pickPage(pg.dataset.href); return; }
  const add = e.target.closest('[data-add]');
  if (add) {
    flushLinkStep();
    linkPop.querySelector(`[data-g="${add.dataset.add}"]`).hidden = false;
    const row = add.parentElement;
    add.remove();
    row.hidden = !row.childElementCount;
    linkPop.querySelector(`[data-f="${add.dataset.add}"]`).focus();
    placeLinkPop();
    return;
  }
  const radio = e.target.closest('.lk-radio');
  if (radio) { for (const r of linkPop.querySelectorAll('.lk-radio')) r.setAttribute('aria-checked', String(r === radio)); writeLinkForm(); return; }
  const clear = e.target.closest('.lk-clear');
  if (!clear) return;
  const f = clear.parentElement.querySelector('[data-f]');
  if (!f) { const i = linkPop.querySelector('.lk-input'); i.value = ''; showLinkList(true); i.focus(); if (!linkTarget) linkPop.dataset.cleared = '1'; return; }
  f.value = '';
  if (f.dataset.f !== 'phone') clear.hidden = true;
  writeLinkForm();
  f.focus();
});
linkPop.addEventListener('change', (e) => {
  if (!e.target.matches('.lk-box')) return;
  delete linkPop.dataset.picked; // the last step is the box now, and Undo undoes it
  if (linkTarget) return;
  setButton((b) => { if (e.target.checked) b.newTab = true; else delete b.newTab; }, 'Link changed');
});
// A click anywhere else closes the editor (read for the panel's tabs).
// A press on Undo with a Scrolling block's link editor open on a page just picked only closes it, the link kept; the next
// press takes the link (CAP-T12LINKUNDO.json A and B, R1 and R2 alike). Read on Scrolling's Attach link, the last pick in
// that opening only. Everything else undoes as before: nothing picked, a link typed without Enter, the editor reopened by
// Edit on a link it has (a pick there too), the new-tab box pressed after the pick, any step taken after it, Cmd+Z or a
// keyboard press on Undo. The pick must still be the last step: same undo depth, same model.
const undoStepNow = () => `${undoStack.length} ${JSON.stringify(model)}`;
let linkPickedAt = null;
let undoClosedLink = null; // the step a press on Undo saw when it only closed the editor; its click skips only on that step
// The page picked in this opening still in the field, picked last or taken back by Cmd+Z since (Escape above).
const scrollLinkShown = () => { const b = B(linkSid, linkPop.dataset.bid), v = linkPop.dataset.picked; return b?.type === 'scrolling' && !!v && linkPop.querySelector('.lk-input')?.value === v && (!b.href || b.href === v); };
// Attach link on a Scrolling block with no link, untouched since it opened: nothing typed, picked or cleared, no other kind,
// no step taken, the field empty. Only that state was read (CAP-T12LINKZ.json Z10, Z13).
let linkFreshAt = null;
const scrollLinkEmpty = () => { const b = B(linkSid, linkPop.dataset.bid); return b?.type === 'scrolling' && !!linkPop.dataset.fresh && !!linkPop.dataset.untouched && linkFreshAt === undoStepNow() && !b.href && !linkPop.dataset.picked && !linkPop.dataset.cleared && linkPop.querySelector('.lk-input')?.value === ''; };
const scrollLinkPicked = () => { const b = B(linkSid, linkPop.dataset.bid); return b?.type === 'scrolling' && !!linkPop.dataset.picked && !!b.href && linkPop.querySelector('.lk-input')?.value === b.href && linkPickedAt === undoStepNow(); };
const closeLinkOutside = (e) => {
  undoClosedLink = null;
  if (linkPop.contains(e.target)) return;
  linkBarClosed = !linkPop.hidden && linkFromBar && !!e.target.closest?.('#block-toolbar [data-tb="link"]');
  const keep = !linkPop.hidden && !!e.target.closest?.('#undo') && scrollLinkPicked();
  // A press on the held Attach link closes the editor and leaves the focus on the Link row's Edit, not opening it again
  // (CAP-T12HELDLINK.json P1 and P2, R1 and R2 alike). The pointerdown's default is stopped, so the press moves no focus.
  // After a link typed in the field and not entered, the same press takes the link and leaves the focus on the row's link
  // itself (CAP-T12TYPEDLINK.json T1 and T2, R1 and R2 alike). With nothing typed the editor stays open (no link row then).
  const held = !linkPop.hidden && !!e.target.closest?.('#block-panel .bp-scr-attach[data-held]');
  const typed = !linkPop.hidden && !held && !!e.target.closest?.('#block-panel .bp-scr-attach');
  closeLinkPopover();
  if (keep) undoClosedLink = undoStepNow();
  const to = held ? blockPanel.querySelector('.bp-link-actions [data-link="edit"]') : typed && blockPanel.querySelector('#block-panel .bp-link .bp-link-url');
  if (to) { e.preventDefault(); to.focus(); }
};
document.addEventListener('pointerdown', closeLinkOutside, true);
// The values with a range of their own (BLOCKDESIGN.json); the others are a field of DESIGN_FIELDS.
const RANGE_LIMITS = { strokePx: 50, padY: 20, padX: 20, padT: 20, padR: 20, padB: 20, padL: 20, blurPx: 100 };
let rangeDrag = null; // a range being dragged: its block moves with it, one undo step when let go
blockPanel.addEventListener('input', (e) => {
  const r = e.target.closest('input[type="range"][data-design]');
  if (!r || !sel) return;
  const b = B(sel.sid, sel.bid), bag = designBag(bp), k = r.dataset.design;
  rangeDrag ??= { before: JSON.stringify(model), fit: b.type === 'text' && FIT_KEYS.has(k) ? contentRows(b, measure(feEl(sel.sid))) : null };
  b[bag] = { ...(b[bag] || {}), [k]: Number(r.value), ...(k === 'strokePx' && thickOn(b) ? { strokeSize: 'custom' } : {}) };
  renderSectionDom(sel.sid);
  const t = r.parentElement.querySelector('input[type="text"]');
  if (t) t.value = t.value.replace(/^[\d.]+/, r.value);
});
// The <> on a Thickness field, and the same pull with nothing to show for it at the right of Corner's and Padding's
// (CAP-T7SCRUB3.json): 0.4 a pixel, down to 0, with the block following; letting go is the same as typing it, so one undo
// step and the same rows (CAP-T7THICK3.json, CAP-T7THICK4.json).
const SCRUB_PER_PX = 0.4;
blockPanel.addEventListener('pointerdown', (e) => {
  const grip = e.target.closest('[data-scrub]');
  if (!grip || !sel) return;
  e.preventDefault();
  grip.setPointerCapture(e.pointerId); // or a pull off the panel, over a video's frame, never hears the rest
  const input = grip.parentElement.querySelector('input[data-design], input[data-stack-field]'), sid = sel.sid, b = B(sid, sel.bid), bag = designBag(bp), k = grip.dataset.scrub;
  const unit = input.value.endsWith('%') ? '%' : 'px', start = parseFloat(input.value) || 0, x0 = e.clientX, had = b[bag]?.[k], [lo, hi] = SHADOW_LIMITS[k] || [0, RANGE_LIMITS[k] ?? 1000], valueAt = (x) => Math.min(hi, Math.max(lo, start + Math.round((x - x0) * SCRUB_PER_PX)));
  const show = (v) => { b[bag] = { ...(b[bag] || {}), [k]: v }; renderSectionDom(sid); input.value = `${v}${unit}`; };
  const move = (m) => show(valueAt(m.clientX));
  const on = [[window, 'pointermove', move], [window, 'pointerup', up], [window, 'pointercancel', up], [window, 'keydown', up], [win, 'keydown', up]];
  function up(m) {
    if (m.type === 'keydown' && m.key !== 'Escape') return;
    for (const [o, t, f] of on) o.removeEventListener(t, f, true);
    if (m.type === 'keydown') { m.preventDefault(); m.stopImmediatePropagation(); } // Escape is a cancel too; the block stays selected
    const v = m.type === 'pointerup' ? valueAt(m.clientX) : start; // a cancelled pull puts the value back, no undo step
    b[bag] = { ...(b[bag] || {}) };
    if (had === undefined) delete b[bag][k]; else b[bag][k] = had;
    renderSectionDom(sid);
    if (v === start) { input.value = `${start}${unit}`; return; }
    input.value = String(v);
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  for (const [o, t, f] of on) o.addEventListener(t, f, true);
});
// The four Corner fields take the same pull from anywhere on them, and a press with no pull goes on into the field (CAP-T7CORNERS.json, CAP-T7CORNERS2.json).
blockPanel.addEventListener('pointerdown', (e) => {
  const input = e.target.closest?.('.st-corners input[data-stack-field]');
  if (!input || !sel || e.button) return;
  const sid = sel.sid, b = B(sid, sel.bid), bag = designBag(bp), n = Number(input.dataset.stackField[1]), had = b[bag]?.corners, x0 = e.clientX, start = parseFloat(input.value) || 0;
  const valueAt = (x) => Math.min(1000, Math.max(0, start + Math.round((x - x0) * SCRUB_PER_PX)));
  let pulled = false;
  const paint = (v) => { const now = [...designFor(b, bp).corners]; now[n] = v; b[bag] = { ...(b[bag] || {}), corners: now }; renderSectionDom(sid); input.value = String(v); input.setSelectionRange(0, 0); };
  const move = (m) => { if (!pulled && Math.abs(m.clientX - x0) < 3) return; if (!pulled) { pulled = true; input.setPointerCapture(e.pointerId); } m.preventDefault(); paint(valueAt(m.clientX)); };
  const on = [[window, 'pointermove', move], [window, 'pointerup', up], [window, 'pointercancel', up], [window, 'keydown', up], [win, 'keydown', up]];
  function up(m) {
    if (m.type === 'keydown' && m.key !== 'Escape') return;
    for (const [o, t, f] of on) o.removeEventListener(t, f, true);
    if (!pulled) return; // Escape before any pull is the field's own
    if (m.type === 'keydown') { m.preventDefault(); m.stopImmediatePropagation(); } // Escape mid-pull is a cancel; the block stays selected
    const v = m.type === 'pointerup' ? valueAt(m.clientX) : start, k = input.dataset.stackField; // a cancelled pull puts the value back
    b[bag] = { ...(b[bag] || {}) };
    if (had === undefined) delete b[bag].corners; else b[bag].corners = had;
    renderSectionDom(sid);
    if (v === start) { input.value = String(start); return; }
    input.value = String(v);
    input.dispatchEvent(new Event('change', { bubbles: true }));
    blockPanel.querySelector(`.st-corners input[data-stack-field="${k}"]`)?.focus();
  }
  for (const [o, t, f] of on) o.addEventListener(t, f, true);
});
function onDesignChange(e) {
  const input = e.target.closest('input[data-design]');
  if (!input || !sel) return;
  e.stopImmediatePropagation();
  const before = rangeDrag?.before ?? JSON.stringify(model), fit = rangeDrag?.fit ?? null;
  rangeDrag = null;
  const b = B(sel.sid, sel.bid);
  const k = input.dataset.design;
  const bag = designBag(bp), twin = scaleLinked(b, 'design') && designTwin(k); // a linked Scale pair takes both (scale-link.js)
  let held = null; // a Transforms box's refusal [field] or hold [field, typed], said under it after the redraw (scout 16)
  designChange(b, twin ? [k, twin] : [k], () => {
    const d = { ...(b[bag] || {}) };
    // A number typed after the shown unit joins it, as on Animation's fields: 0px then 5 is 5px.
    const val = parseFloat(input.value.replace(/,/g, '').replace(/^(-?[\d.]*)(?:%|px|°|s)(?=[\d.])/, '$1'));
    if (k in SHADOW_LIMITS) { if (!Number.isFinite(val)) return; const [lo, hi] = SHADOW_LIMITS[k]; d[k] = Math.max(lo, Math.min(hi, Math.round(val))); }
    else if (k === 'colGap') { const g = colGapOf(val); if (g == null) return; d[k] = g; } // a Text's Gap, 8 to 96 (text-columns.js)
    else if (k === 'colBalance') { if (input.checked) delete d[k]; else d[k] = false; } // a Text's Balance, on unless set off
    else if (k === 'moreLines' || k === 'moreText') { const v = readMoreValue(k, input.value); if (v === undefined) return; if (v === null) delete d[k]; else d[k] = v; } // a Text's Read more (text-readmore.js)
    else if (k === 'countSecs') { const v = countSecsValue(input.value); if (v === undefined) return; if (v === null) delete d[k]; else d[k] = v; } // a Text's Count Up Duration (count-up.js)
    else if (k === 'calloutTitle') { const v = calloutTitleValue(input.value, d.callout); if (v === null) delete d[k]; else d[k] = v; } // a Text's Callout title (text-callout.js)
    else if (k in RANGE_LIMITS) { if (!Number.isFinite(val)) return; d[k] = Math.max(0, Math.min(RANGE_LIMITS[k], val)); if (k === 'strokePx' && thickOn(b)) { d.strokeSize = 'custom'; thickCustom.from = null; } }
    // A value set on the phone stays the phone's, even at the default (PERLAYOUT.json).
    else if (bag === 'designMobile') {
      const f = DESIGN_FIELDS.find((x) => x[0] === k);
      if (input.type === 'checkbox') d[k] = input.checked;
      else if (!Number.isFinite(val)) { if (f) held = [f]; return; }
      else { d[k] = f ? Math.min(f[4], Math.max(f[3], val)) : val; if (f && d[k] !== val) held = [f, val]; }
    } else if (input.type === 'checkbox') { if (input.checked) d[k] = true; else delete d[k]; }
    else {
      const f = DESIGN_FIELDS.find((x) => x[0] === k) || [k, k, 'px', 0, 500], known = DESIGN_FIELDS.includes(f);
      if (!Number.isFinite(val)) { if (known) held = [f]; return; }
      const c = Math.min(f[4], Math.max(f[3], val));
      if (known && c !== val) held = [f, val];
      if (c === (DESIGN_DEFAULTS[k] ?? 0)) delete d[k]; else d[k] = c;
    }
    if (twin) { if (k in d) d[twin] = d[k]; else delete d[twin]; }
    if (Object.keys(d).length) b[bag] = d; else delete b[bag];
  }, fit);
  const typing = document.activeElement === input; // Enter keeps the focus, and with it Reset (CAP-L6RESET.json)
  const from = k === 'strokePx' && input.type === 'range' ? thickJoin(`${b.id} ${bp}`, before, undoStack, undoRuns) : before; commit(from, `${k} set on ${b.id}`, from !== before);
  renderBlockPanel();
  if (typing) caretAtEnd(blockPanel.querySelector(`input[data-design="${k}"]`));
  // A Transforms box (Opacity, Rotate, Scale, Offset, Skew) says why it refused or held a typed value, in a role=alert line
  // under its row, as the stand-in and Site Styles boxes do (ours, scout 16): "Opacity is at most 100%; set to 100%."
  const box = held && blockPanel.querySelector(`input[type="text"][data-design="${k}"]`);
  if (box) {
    const [[, , , lo, hi], was] = held, name = box.getAttribute('aria-label');
    sayUnder(box, was === undefined ? `${name} takes a number from ${designText(k, lo)} to ${designText(k, hi)}; it stays ${box.value}.`
      : `${name} is at ${was > hi ? 'most' : 'least'} ${designText(k, was > hi ? hi : lo)}; set to ${box.value}.`);
  }
}
panel.addEventListener('change', onDesignChange, true);
// The Rotate dial (rotate-dial.js) writes through the Rotate field: live on the block while held, and the field's change
// on let go, so the drag is one undo step from before the press; a cancel puts the model back, no step.
const rotateIn = () => blockPanel.querySelector('input[type="text"][data-design="rotate"]');
const rotateStore = (before) => {
  const input = rotateIn();
  if (!input) return;
  rangeDrag = before ? { before, fit: null } : null;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  blockPanel.querySelector('[data-rotate-dial]')?.focus(); // the change draws the panel again
};
bindRotateDial(blockPanel, {
  hold() {
    if (!sel) return null;
    const sid = sel.sid, b = B(sid, sel.bid), bag = designBag(bp), before = JSON.stringify(model), start = designFor(b, bp).rotate;
    let at = start;
    return {
      show(v) {
        at = v;
        b[bag] = { ...(b[bag] || {}), rotate: v };
        renderSectionDom(sid);
        const input = rotateIn(), mark = blockPanel.querySelector('[data-rotate-dial]');
        if (input) input.value = designText('rotate', v);
        if (mark) { mark.setAttribute('aria-valuenow', v); mark.setAttribute('aria-valuetext', `${v}°`); mark.firstElementChild.style.transform = `rotate(${v}deg)`; }
      },
      cancel() { model = JSON.parse(before); renderSectionDom(sid); renderBlockPanel(); blockPanel.querySelector('[data-rotate-dial]')?.focus(); },
      done() { if (at === start) { this.cancel(); return; } rotateStore(before); },
    };
  },
  set(v) { const input = rotateIn(); if (!input || !sel) return; input.value = designText('rotate', v); rotateStore(null); },
}, () => [window, win].filter(Boolean));
// The chain between Scale X and Y (scale-link.js): a press is one undo step, and switched on, Y takes X's value.
// New blocks follow the last press once it has been switched on.
blockPanel.addEventListener('click', (e) => {
  const t = e.target.closest('[data-scale-link]');
  if (!t || !sel) return;
  e.preventDefault();
  const b = B(sel.sid, sel.bid), g = t.dataset.scaleLink, on = !scaleLinked(b, g), before = JSON.stringify(model);
  b.scaleLock = { ...(b.scaleLock || {}), [g]: on };
  model.scaleLockNew = on;
  if (on && g === 'design') {
    const d = designFor(b, bp), bag = designBag(bp);
    if (d.sy !== d.sx) designChange(b, ['sx', 'sy'], () => { const n = { ...(b[bag] || {}) }; if (bag !== 'designMobile' && d.sx === DESIGN_DEFAULTS.sy) delete n.sy; else n.sy = d.sx; if (Object.keys(n).length) b[bag] = n; else delete b[bag]; });
  }
  if (on && g === 'pose' && anim.i != null) {
    const key = poseKey(anim.tab), p = key && animRows()[anim.i]?.[key];
    if (p && p[3] !== p[2]) { b.animations = [...b.animations]; animPut(b.animations, anim.i, `${key}:3Y`, p[2]); renderSectionDom(sel.sid); }
  }
  commit(before, on ? 'Link Scale X and Y' : 'Unlink Scale X and Y');
  renderBlockPanel();
  blockPanel.querySelector(`[data-scale-link="${g}"]`)?.focus();
});
// ArrowUp and ArrowDown step a Scale box by 1, Shift by 10, each key one undo step; a linked pair moves together.
blockPanel.addEventListener('keydown', (e) => {
  if ((e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || e.altKey || e.metaKey || e.ctrlKey || !sel) return;
  const f = e.target, k = f.matches?.('input[type="text"][data-design]') ? f.dataset.design : f.matches?.('input[data-afield]') ? f.dataset.afield : null;
  if (!k || !(designTwin(k) || poseTwin(k))) return;
  e.preventDefault();
  f.value = String(scaleStep(f.value, e.key, e.shiftKey));
  f.dispatchEvent(new Event('change', { bubbles: true }));
  if (f.dataset.afield) caretAtEnd(blockPanel.querySelector(`input[data-afield="${k}"]`)); // the change blurs it and draws the panel again
});
// ArrowUp and ArrowDown step a Drop Shadow field by 1px, Shift by 10, within its limits, each key one undo step (shadow-rows.js).
blockPanel.addEventListener('keydown', (e) => {
  if ((e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || e.altKey || e.metaKey || e.ctrlKey || !sel) return;
  const f = e.target, k = f.matches?.('input[type="text"][data-design]') ? f.dataset.design : null, lim = k && SHADOW_LIMITS[k];
  if (!lim) return;
  e.preventDefault();
  const v = Math.max(lim[0], Math.min(lim[1], Math.round(parseFloat(f.value) || 0) + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1)));
  f.value = `${v}px`;
  f.dispatchEvent(new Event('change', { bubbles: true }));
});
// The ? by Video Storage: a tip over a dark overlay; Escape or a press on the overlay closes it, and the block doesn't change (CAP-T7TIP.json, CAP-T7TIP2.json). The words are ours.
function openVideoTip(btn) {
  const P = blockPanel.getBoundingClientRect(), q = btn.getBoundingClientRect();
  const over = document.createElement('div'), box = document.createElement('div');
  over.className = 'video-tip-over';
  box.className = 'video-tip-box';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Video Storage');
  box.textContent = 'A video you add stays in this tab. Nothing is uploaded.';
  box.style.cssText = `left:${P.left + 10}px;top:${q.top - 64}px`;
  const close = () => { over.remove(); box.remove(); document.removeEventListener('keydown', onKey, true); btn.setAttribute('aria-expanded', 'false'); btn.focus(); };
  const onKey = (e) => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); close(); };
  over.addEventListener('click', close);
  document.addEventListener('keydown', onKey, true);
  document.body.append(over, box);
  btn.setAttribute('aria-expanded', 'true');
}
blockPanel.addEventListener('click', (e) => { const t = e.target.closest('[data-video-tip]'); if (t) { e.preventDefault(); e.stopPropagation(); openVideoTip(t); } });
blockPanel.addEventListener('change', onDesignChange, true);

// The text toolbar (E4, parity/findings/TEXTOPS.json), in the oracle's order: Text Style,
// Bold, Italic, Quote, Bullet List, Numbered List, Strike, Outdent, Indent, Text Alignment,
// Clear Formatting, Text Color, Scaled Text, Text Highlight and Link. Not built: Squarespace AI.
const textBar = $('text-bar');
let textMenu = null; // 'style' | 'align' | null
// The checked swatch: the color span around the selection, else the palette color equal to
// the text's computed color (the oracle checks Darkest on plain black text, TEXTCOLOR.json).
function currentColorKey() {
  const sel = win.getSelection();
  const k = fmt.currentTextColor(editing.ce, sel);
  if (k || !sel.rangeCount) return k;
  const n = sel.getRangeAt(0).startContainer;
  const el = n.nodeType === 1 ? n : n.parentElement;
  const rgb = win.getComputedStyle(el).color;
  return (textSwatches().find(([, , c]) => c === rgb) || [])[1] || null;
}
// The Text Color swatches in the site's palette as it stands: a press applies the role's class, whose color
// follows the palette, so the swatch shows that color. The untouched demo palette keeps the read rgb.
function textSwatches() {
  const v = resolveSiteStyles(model.siteStyles).vars;
  if (!v) return fmt.TEXT_COLORS;
  return fmt.TEXT_COLORS.map(([l, k]) => [l, k, `rgb(${hslToRgb(v[PALETTE_VARS.indexOf(k)]).join(', ')})`]);
}
// The words selected inside the block being written, '' when none (the text bar's count, text-count.js).
const selectedIn = (ce) => { const sel = win.getSelection(); return sel?.rangeCount && !sel.isCollapsed && ce.contains(sel.getRangeAt(0).commonAncestorContainer) ? sel.toString() : ''; };
function renderTextBar() {
  if (editing) txPreview.end(); // a redraw is a pick, a close or a new selection: the previewed words go back first
  if (!editing || editing.soft || editing.barGone || document.body.classList.contains('is-preview')) { textBar.hidden = true; textMenu = null; return; }
  // A bar button holding the focus keeps it through the redraw: a style picked from the keyboard moves the selection, and
  // the selectionchange that follows draws the bar again after text-menu-keys.js gave Text Style the focus (ours, J14).
  const kept = textBar.contains(document.activeElement) && document.activeElement.matches('.tx-row button[data-fmt]') ? document.activeElement.dataset.fmt : null;
  textBar.innerHTML = textBarHtml(fmt.currentStyle(editing.ce, win.getSelection()), textMenu, textMenu === 'color' ? currentColorKey() : null, textMenu === 'color' ? customColor : null, toggleStates(editing.ce, win.getSelection(), editing.strikeNext), textMenu === 'color' ? textSwatches() : undefined, currentList(editing.ce, win.getSelection()), blockCountHtml(editing.ce.innerText, selectedIn(editing.ce), model.lang || 'en'));
  if (kept) textBar.querySelector(`.tx-row button[data-fmt="${kept}"]`)?.focus({ preventScroll: true });
  paintCustomColor();
  // The color popover is centred under its button, 6px below it (TEXTCOLOR.json).
  const cp = textBar.querySelector('.tx-colors'), cb = textBar.querySelector('[data-fmt="color-menu"]');
  if (cp && cb) { cp.style.left = `${cb.offsetLeft + cb.offsetWidth / 2 - 127}px`; cp.style.top = `${cb.offsetTop + cb.offsetHeight + 6}px`; }
  const mp = textBar.querySelector('.tx-markers'), mb = textBar.querySelector('[data-fmt="marker-menu"]'); // List Marker's menu, under its button
  if (mp && mb) mp.style.left = `${mb.offsetLeft}px`;
  textBar.hidden = false;
  placeTextBar();
}
// The highest top a bar may take in the stage (st, #stage's box): 8 px under an unsaved-draft notice still up
// (draft-keep.js, z-index 70), so the notice covers none of its tools and the bar none of it; with no notice, none.
function noticeClear(st, notice = document.querySelector('.draft-bar')?.getBoundingClientRect()) {
  return notice?.height ? notice.bottom + 8 - st.top : -Infinity;
}
function placeTextBar() {
  const st = stage.getBoundingClientRect();
  const el = blockEl(editing.bid), row = textBar.querySelector('.tx-row');
  if (!el || !row) return;
  const box = el.getBoundingClientRect(), words = editing.ce.getBoundingClientRect();
  const block = { left: box.left, top: Math.min(box.top, words.top), bottom: Math.max(box.bottom, words.bottom) };
  const line = textCaretLine(editing.ce, win.getSelection());
  const fr = frame.getBoundingClientRect(), height = row.scrollHeight;
  const compact = st.width < 768 || textBar.classList?.contains('is-tight');
  const p = textBarPosition(block, fr, st, noticeClear(st), height, line, compact);
  // Keep More next to the text when its extra rows open above it.
  const above = p.top + (p.limit || height) <= fr.top - st.top + (line || block).top + 0.01;
  row.style.flexWrap = height > 44 && above ? 'wrap-reverse' : '';
  row.style.maxHeight = p.limit ? `${p.limit}px` : '';
  row.style.overflowY = p.limit ? 'auto' : '';
  textBar.style.left = `${p.left}px`;
  textBar.style.top = `${p.top}px`;
}
// More changes the bar height without changing the frame or the text selection.
new window.ResizeObserver(() => { if (editing && !textBar.hidden) placeTextBar(); }).observe(textBar);
// A scroll or a resize moves the bar; while a style or colour is previewed (or about to be) it only moves, as a redraw
// would end the preview: a Heading 1 shown grows the block, and its resize put the words back (text-preview.js).
const followTextBar = () => { if (!editing) return; if (txPreview.busy && !textBar.hidden) placeTextBar(); else renderTextBar(); };
function applyFormat(act, value) {
  const ed = editing;
  if (!ed) return;
  const sel = win.getSelection();
  txPreview.end(); // a pick writes on the words as they were, not on their preview
  const [kind, arg] = act.split(':');
  const was = ed.ce.innerHTML;
  if (kind === 'style') fmt.setStyle(doc, ed.ce, sel, value);
  if (kind === 'strike' && sel.isCollapsed) { ed.strikeNext = ed.strikeNext ? null : { on: !fmt.caretInMark(ed.ce, sel, 'strike'), at: String(fmt.caretPlace(ed.ce, sel)) }; ed.ce.focus(); return; }
  if (kind === 'bold' || kind === 'italic') { ed.strikeNext = null; fmt.toggleMark(ed.ce, sel, kind); }
  if (kind === 'strike') fmt.toggleMark(ed.ce, sel, kind);
  if (kind === 'quote' || kind === 'bullet' || kind === 'numbered') fmt.toggleWrap(doc, ed.ce, sel, kind);
  if (kind === 'indent') fmt.indent(ed.ce, sel, 1);
  if (kind === 'outdent') fmt.indent(ed.ce, sel, -1);
  if (kind === 'align') fmt.align(ed.ce, sel, arg);
  if (kind === 'clear') fmt.clearFormatting(ed.ce, sel);
  // Highlight takes the keys from the text: arrows and letters do nothing, a color does nothing, and
  // Bold still acts on the word (CAP-E4FRESH3.json).
  if (kind === 'color' && !ed.keysOff) fmt.setTextColor(ed.ce, sel, value);
  if (kind === 'highlight' && fmt.addHighlight(doc, ed.ce, sel)) { ed.ce.blur(); ed.keysOff = true; }
  if (kind === 'scaled') fmt.toggleScaled(doc, ed.ce, sel);
  // A list's marker or its Accent is a class on the list the caret is in, one undo step of its own (list-markers.js).
  if (kind === 'marker' || kind === 'marker-accent') { ed.stepNext = true; if (kind === 'marker') setListMarker(currentList(ed.ce, sel), value); else setListAccent(currentList(ed.ce, sel), value === 'on'); }
  if (!ed.keysOff) ed.ce.focus();
  if (ed.ce.innerHTML !== was) { ed.strikeNext = null; joinOrStep(ed); onTextInput(); }
}
// The Custom tab of Text Color (parity/findings/TEXTCOLOR.json, custom). A color map, a hue bar and a
// Hex field. Each pick is written at once and the popover stays open. null is the Palette tab.
let customColor = null;
const hsvToHex = ({ h, s, v }) => {
  const f = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); };
  return `#${f(5)}${f(3)}${f(1)}`.toUpperCase();
};
const hexToHsv = (hex) => {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
  const v = Math.max(r, g, b), d = v - Math.min(r, g, b);
  const h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: v ? d / v : 0, v };
};
const fullHex = (t) => (/^#[0-9a-f]{6}$/i.test(t) ? t : /^#[0-9a-f]{3}$/i.test(t) ? t.replace(/[0-9a-f]/gi, '$&$&') : null)?.toUpperCase() ?? namedHex(t);
// What the selection has now: its color as hex, and whether it is a custom one.
function selectionColor() {
  const s0 = win.getSelection();
  const n = s0.rangeCount ? s0.getRangeAt(0).startContainer : editing.ce;
  const [r, g, b] = win.getComputedStyle(n.nodeType === 1 ? n : n.parentElement).color.match(/\d+/g).map(Number);
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}
function openCustomColor() {
  const hex = selectionColor();
  customColor = { ...hexToHsv(hex), hex };
}
function paintCustomColor() {
  const c = customColor, map = textBar.querySelector('.tx-cmap');
  if (!c || !map) return;
  const thumb = map.firstChild;
  thumb.style.left = `${c.s * 254 - 8}px`;
  thumb.style.top = `${(1 - c.v) * 240 - 8}px`;
  thumb.style.background = c.hex;
  thumb.setAttribute('aria-valuenow', Math.round(c.s * 100));
  thumb.setAttribute('aria-valuetext', `Saturation ${Math.round(c.s * 100)}%, Brightness ${Math.round(c.v * 100)}%`);
  map.style.backgroundColor = `hsl(${c.h}, 100%, 50%)`;
  const hue = textBar.querySelector('.tx-chue').firstChild;
  hue.style.left = `${3 + (c.h / 360) * 234}px`;
  hue.setAttribute('aria-valuenow', Math.round(c.h));
  const input = textBar.querySelector('input[aria-label="Hex"]');
  if (input !== document.activeElement) input.value = c.hex;
}
function pickCustomColor() {
  if (!editing) return;
  const was = editing.ce.innerHTML;
  fmt.setCustomColor(editing.ce, win.getSelection(), customColor.hex);
  if (editing.ce.innerHTML !== was) joinOrStep(editing);
  onTextInput();
  paintCustomColor();
}
// The selection as text offsets in root, and back: a color span moves no letters, so they survive a restored innerHTML.
function textOffsets(root) {
  const s0 = win.getSelection();
  if (!s0.rangeCount || !root.contains(s0.getRangeAt(0).startContainer)) return null;
  const r = s0.getRangeAt(0), at = (n, o) => { const q = doc.createRange(); q.setStart(root, 0); q.setEnd(n, o); return q.toString().length; };
  return [at(r.startContainer, r.startOffset), at(r.endContainer, r.endOffset)];
}
function selectOffsets(root, [a, b]) {
  const w = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT), r = doc.createRange();
  let n, seen = 0, start = false;
  while ((n = w.nextNode())) {
    const end = seen + n.length;
    if (!start && a <= end) { r.setStart(n, a - seen); start = true; }
    if (start && b <= end) { r.setEnd(n, b - seen); win.getSelection().removeAllRanges(); win.getSelection().addRange(r); return; }
    seen = end;
  }
}
function dragCustomColor(e, el, read) {
  // A cancelled drag puts the text and the picker back as they were at the press.
  const ed = editing, was = ed?.ce.innerHTML, sel = ed && textOffsets(ed.ce), color = customColor && { ...customColor };
  const cancel = () => {
    up();
    if (ed && editing === ed && ed.ce.innerHTML !== was) { setRawHtml(ed.ce, was); if (sel) selectOffsets(ed.ce, sel); onTextInput(); }
    if (customColor && color) { customColor = color; paintCustomColor(); }
  };
  const move = (ev) => {
    const r = el.getBoundingClientRect();
    read(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)));
    customColor.hex = hsvToHex(customColor);
    pickCustomColor();
  };
  const up = () => { document.removeEventListener('pointerup', done); document.removeEventListener('pointercancel', cancel); document.removeEventListener('pointermove', move); };
  const done = () => { up(); if (customColor) addRecentColor(customColor.hex); };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', done);
  document.addEventListener('pointercancel', cancel);
  move(e);
}
textBar.addEventListener('pointerdown', (e) => {
  const map = e.target.closest('.tx-cmap'), hue = e.target.closest('.tx-chue');
  if (map) dragCustomColor(e, map, (x, y) => { customColor.s = x; customColor.v = 1 - y; });
  if (hue) dragCustomColor(e, hue, (x) => { customColor.h = x * 360; });
  if ((map || hue) && editing) editing.colorKeys = false;
});
// The handles take the keys too (J14; ours, not read on the oracle): on the Color Map Left and Right turn the saturation and Up
// and Down the brightness, on the Hue Left and Right the hue, 1 a press and 10 with Shift. The words keep their selection, as in
// a drag, and the keys pressed while a handle has the focus are one undo step. Escape closes the popover and gives the text the focus.
textBar.addEventListener('keydown', (e) => {
  const thumb = e.target.closest?.('.tx-cthumb'), ed = editing, c = customColor;
  if (!thumb || !ed || !c || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') {
    e.preventDefault(); e.stopPropagation();
    const off = textOffsets(ed.ce);
    ed.colorKeys = false; textMenu = null; customColor = null; renderTextBar();
    ed.ce.focus();
    if (off) selectOffsets(ed.ce, off);
    return;
  }
  const hue = !!thumb.closest('.tx-chue'), step = e.shiftKey ? 10 : 1;
  const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0, dy = hue ? 0 : e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0;
  if (!dx && !dy) return;
  e.preventDefault(); e.stopPropagation();
  const pct = (x, d) => Math.max(0, Math.min(100, Math.round(x * 100) + d)) / 100;
  if (hue) c.h = Math.max(0, Math.min(360, Math.round(c.h) + dx));
  else { c.s = pct(c.s, dx); c.v = pct(c.v, dy); }
  c.hex = hsvToHex(c);
  if (ed.colorKeys) ed.lastInput = performance.now(); // the run joins its first step however slow the keys
  ed.colorKeys = true;
  pickCustomColor();
});
textBar.addEventListener('focusout', (e) => { if (editing && e.target.matches?.('.tx-cthumb') && !e.relatedTarget?.matches?.('.tx-cthumb')) editing.colorKeys = false; });
textBar.addEventListener('input', (e) => {
  if (e.target.matches('input[aria-label="Alpha"]')) { e.target.value = `${e.target.value.replace(/\D/g, '')}%`; return; }
  if (!e.target.matches('input[aria-label="Hex"]')) return;
  const hex = fullHex(e.target.value.trim());
  if (hex) { customColor = { ...hexToHsv(hex), hex }; pickCustomColor(); }
});
textBar.addEventListener('focusout', (e) => { if (e.target.matches('input[aria-label="Hex"]') && customColor) e.target.value = customColor.hex; });
textBar.addEventListener('change', (e) => { if (e.target.matches('input[aria-label="Hex"]') && customColor && fullHex(e.target.value.trim())) addRecentColor(customColor.hex); });
// A Recent swatch gives the words its colour as a typed Hex does, one undo step of its own; the eyedropper the colour it took.
function pickedTextColor(hex) {
  if (!editing) return;
  addRecentColor(hex);
  customColor = { ...hexToHsv(hex), hex };
  editing.colorKeys = false; editing.stepNext = true;
  pickCustomColor();
  renderTextBar();
}
// Buttons keep the text selection: no focus change on mousedown.
textBar.addEventListener('mousedown', (e) => { if (e.target.closest('button, .tx-swatch, .tx-cmap, .tx-chue')) e.preventDefault(); });
textBar.addEventListener('click', (e) => {
  const recent = e.target.closest('[data-recent-color]');
  if (recent && editing) { pickedTextColor(recent.dataset.recentColor); return; }
  if (e.target.closest('[data-recent-eye]') && editing) { const ed = editing; pickScreenColor().then((rgb) => { if (rgb && editing === ed && customColor) pickedTextColor(toHex(rgb).toUpperCase()); }); return; }
  const ctab = e.target.closest('[data-ctab]');
  if (ctab && editing) { if (ctab.dataset.ctab === 'Custom') openCustomColor(); else customColor = null; renderTextBar(); return; }
  const sw = e.target.closest('input[data-fmt="color"]');
  if (sw && editing) { textMenu = null; applyFormat('color', sw.dataset.v); renderTextBar(); return; }
  const b = e.target.closest('button[data-fmt]');
  if (!b || !editing || b.disabled) return;
  const act = b.dataset.fmt;
  if (act === 'link') { openTextLink(b); return; }
  if (act === 'color-menu') { customColor = null; if (textMenu !== 'color' && fmt.currentTextColor(editing.ce, win.getSelection()) === 'custom') openCustomColor(); }
  if (act === 'style-menu' || act === 'align-menu' || act === 'color-menu' || act === 'marker-menu') { const m = act.replace('-menu', ''); textMenu = textMenu === m ? null : m; renderTextBar(); return; }
  textMenu = null;
  if (act === 'style' || act === 'marker' || act === 'marker-accent') applyFormat(act, b.dataset.v); else applyFormat(act);
  renderTextBar();
});
// Pointing at or focusing a Text Style or a Text Color swatch shows it on the selected words until a pick or a leave (text-preview.js).
const txPreview = textPreview({ bar: textBar, getRoot: () => editing?.ce || null, offsets: textOffsets, select: selectOffsets,
  apply: (kind, v) => { const sel = win.getSelection(); if (kind === 'style') fmt.setStyle(doc, editing.ce, sel, v); else if (!editing.keysOff) fmt.setTextColor(editing.ce, sel, v); } });
// Text Style's and Text Alignment's menus from the keyboard (text-menu-keys.js), before the bar's keys so a menu keeps its own.
// Escape there closes the menu alone; the focus stays in the bar and the text keeps its selection.
textMenuKeys({ bar: textBar, close: () => { textMenu = null; customColor = null; renderTextBar(); } });
// The bar's keys after Alt+F10 (text-bar-keys.js); after the click above, so a redrawn bar keeps the focus. Escape closes an
// open menu and gives the text the focus with the selection it had.
const textKeys = textBarKeys({ bar: textBar, back: () => {
  const ed = editing;
  if (!ed) return;
  const off = textOffsets(ed.ce);
  if (textMenu) { textMenu = null; customColor = null; renderTextBar(); }
  ed.ce.focus();
  if (off) selectOffsets(ed.ce, off);
} });

// Text Link (E7, parity/findings/TEXTLINK.json): the popover opens centred under the Link
// button, 10px below it, for the selected text; Enter or a page wraps it in <a href>.
function openTextLink(btnEl) {
  const ed = editing;
  const s0 = win.getSelection();
  if (!ed || !s0.rangeCount) return;
  const range = s0.getRangeAt(0).cloneRange();
  const a = fmt.linkAt(ed.ce, range);
  openLinkPopover(B(ed.sid, ed.bid), (st) => { const r = btnEl.getBoundingClientRect(); return { left: Math.max(8, r.left + r.width / 2 - 160 - st.left), top: r.bottom + 10 - st.top, above: r.top - 10 - st.top }; }, {
    href: a ? a.getAttribute('href') : '',
    newTab: !!a && a.getAttribute('target') === '_blank',
    apply: (href) => {
      if (editing !== ed) return;
      ed.ce.focus();
      const sel2 = win.getSelection(); sel2.removeAllRanges(); sel2.addRange(range);
      textStep(ed, ed.ce.innerHTML, ed.area);
      if (fmt.setLink(doc, ed.ce, sel2, range, href)) onTextInput();
      textStep(ed, ed.ce.innerHTML, ed.area);
      renderTextBar();
    },
    setNewTab: (on) => {
      if (editing !== ed || !ed.ce.isConnected) return;
      textStep(ed, ed.ce.innerHTML, ed.area);
      if (fmt.setLinkTarget(ed.ce, range, on)) onTextInput();
      textStep(ed, ed.ce.innerHTML, ed.area);
    },
  });
}

// When an edit makes the text taller, move the block's end row instead of
// letting the row stretch.
// Undo steps inside one edit (parity/findings/TEXTUNDO.json, CAP-E4BURST.json): a change joins the one
// before it unless about a second has passed, whether typed or pressed on the toolbar.
const TYPING_PAUSE = 1000;
function joinOrStep(ed) {
  const now = performance.now(), split = ed.stepNext || (ed.lastInput && now - ed.lastInput >= TYPING_PAUSE);
  if (split) textStep(ed, ed.prevHtml, ed.prevArea);
  ed.stepNext = false;
  ed.lastInput = now;
}
function textSnap(ed, html, area) {
  const b = B(ed.sid, ed.bid), keep = [b.html, lay(b).area];
  b.html = html;
  lay(b).area = [...area];
  growRows(S(ed.sid));
  const snap = JSON.stringify(model);
  [b.html, lay(b).area] = keep;
  return snap;
}
function textStep(ed, html, area) {
  const snap = textSnap(ed, html, area);
  if (snap !== ed.marks.at(-1)) {
    ed.marks.push(snap);
    (ed.stepHeights ??= new Map()).set(snap, ed.prevHeight);
  }
}
// A word that reads as a domain or a mail address links when a space or Enter follows it
// (TEXTUNDO.json, links), with the http scheme. No path and no end mark.
const endsReal = (w) => LINK_ENDINGS.has(w.slice(w.lastIndexOf('.') + 1).toLowerCase());
const linkFor = (w) => (/^[^\s@]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(w) && endsReal(w) ? `mailto:${w}` : /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(w) && endsReal(w) ? `http://${w}` : null);
function autoLink(ed, inputType, data) {
  const s = win.getSelection();
  if (!s.isCollapsed || !s.focusNode) return;
  let node = s.focusNode, end = s.focusOffset;
  if (inputType === 'insertText' && data === ' ') end -= 1;
  else if (inputType === 'insertParagraph') {
    const p = (node.nodeType === 1 ? node : node.parentElement).closest('p, h1, h2, h3, h4, li, pre, blockquote')?.previousElementSibling;
    node = p;
    while (node?.lastChild) node = node.lastChild;
    end = node?.length ?? 0;
  } else return;
  if (node?.nodeType !== 3 || node.parentElement.closest('a')) return;
  const raw = node.data.slice(0, end).match(/\S+$/)?.[0];
  // Brackets or quotes around it stay outside the link.
  const word = raw?.match(/^\((.+)\)$/)?.[1] ?? raw?.match(/^["“](.+)["”]$/)?.[1] ?? raw;
  const href = word && linkFor(word);
  if (!href) return;
  const stop = end - (raw.length - word.length) / 2;
  const r = doc.createRange();
  r.setStart(node, stop - word.length);
  r.setEnd(node, stop);
  const a = doc.createElement('a');
  a.setAttribute('href', href);
  r.surroundContents(a);
  if (inputType === 'insertText') { const c = doc.createRange(); c.setStart(a.nextSibling, end - stop + 1); c.collapse(true); s.removeAllRanges(); s.addRange(c); }
}
// The browser's own undo, from its Edit menu, walks the same steps.
function onTextBeforeInput(e) {
  // Backspace right after a smart punctuation swap puts the typed letters back, the swap alone undone (text-smartpunct.js).
  if (editing && e.inputType === 'deleteContentBackward' && smartUndo(win.getSelection(), editing.smart)) { e.preventDefault(); editing.smart = null; onTextInput({}); return; }
  // Backspace right after **words** turned Bold (or Italic, Struck) puts the typed marks back, that change alone undone (text-inlinemark.js).
  if (editing && e.inputType === 'deleteContentBackward' && markUndo(editing.ce, win.getSelection(), editing.inline)) { e.preventDefault(); onTextInput({}); return; }
  if (!editing || !e.inputType.startsWith('history')) return;
  e.preventDefault();
  if (e.inputType === 'historyUndo') textUndo(editing); else textRedo(editing);
}
// One of the edit's steps back on the page: its text, its rows, the blocks it pushed. The caret goes to the end (CAP-Y2KEYS.json).
function showTextStep(ed, snap) {
  const s = S(ed.sid), was = JSON.parse(snap).sections.find((o) => o.id === ed.sid), wasB = was.blocks.find((o) => o.id === ed.bid), b = B(ed.sid, ed.bid);
  setRawHtml(ed.ce, wasB.html); // cleaned of script as the canvas draws it (raw-held.js)
  for (const o of s.blocks) {
    const w = was.blocks.find((x) => x.id === o.id);
    if (!w) continue;
    o.layout = w.layout;
    if (o !== b) setArea(blockEl(o.id), lay(o).area);
  }
  Object.assign(s, was, { blocks: s.blocks });
  // The step's block order too, which textSave may have turned (inferred: an undo after it is not read).
  const ix = new Map(was.blocks.map((o, k) => [o.id, k])), order = s.blocks.map((o) => o.id).join();
  s.blocks.sort((x, y) => (ix.get(x.id) ?? Infinity) - (ix.get(y.id) ?? Infinity));
  if (s.blocks.map((o) => o.id).join() !== order) orderBlocksDom(ed);
  b.html = wasB.html;
  drawRows(ed.sid);
  ed.area = [...wasB.layout[bp].area];
  setArea(blockEl(ed.bid), ed.area);
  const ind = feEl(ed.sid).querySelector('.fe-indicator');
  if (ind) setArea(ind, ed.area);
  const r = doc.createRange(), caret = win.getSelection();
  r.selectNodeContents([...ed.ce.querySelectorAll('h1, h2, h3, h4, p, pre')].at(-1) ?? ed.ce);
  r.collapse(false);
  caret.removeAllRanges();
  caret.addRange(r);
  ed.need = contentRows(b, ed.m);
  ed.prevHtml = ed.ce.innerHTML;
  ed.prevArea = [...ed.area];
  ed.prevHeight = textHeight(b);
  ed.lastInput = 0;
  ed.stepNext = true;
  ed.strikeNext = null;
  clearTimeout(ed.saveTimer);
  ed.laid = null;
  renderTextBar();
}
const hasText = (ed, snap) => JSON.parse(snap).sections.find((o) => o.id === ed.sid)?.blocks.some((o) => o.id === ed.bid);
// A step that changes something else, another block's text say: the page is drawn again with the text still open.
function textOnOtherStep(ed, to) {
  editing = null;
  doc.removeEventListener('selectionchange', onTextSelection);
  feEl(ed.sid).style.gridAutoRows = '';
  model = JSON.parse(to);
  selectionLeft.delete(ed.bid);
  previewed.delete(ed.bid);
  renderAll();
  syncLayouts();
  startTextEdit(ed.sid, ed.bid);
  if (ed.soft) { editing.soft = true; blockEl(ed.bid).classList.remove('is-text-editing'); renderTextBar(); placeToolbar(); placeBlockPanel(); }
  updateUi();
}
// Whether going to this step changes only this text, its rows and the blocks it pushed.
function textOnly(ed, snap) {
  const bare = (j) => {
    const m = JSON.parse(j), s = m.sections.find((o) => o.id === ed.sid), b = s?.blocks.find((o) => o.id === ed.bid);
    if (!b) return null;
    b.html = '';
    s.rows = 0;
    for (const o of s.blocks) for (const k of Object.keys(o.layout)) o.layout[k].area = 0;
    s.blocks.sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)); // the order textSave turned is the text's too
    return JSON.stringify(m);
  };
  const a = bare(snap);
  return a !== null && a === bare(textSnap(ed, ed.ce.innerHTML, ed.area));
}
// Cmd+Z in an edit is the page's undo: one step, and the same list carries on under the edit's own steps. The edit stays
// open until a step takes the block itself away (CAP-Y2EDIT.json, CAP-ESC2.json, CAP-Y2KEYS.json, CAP-Y2KEYS2.json).
function textUndo(ed) {
  let to = ed.marks.at(-1), fromPage = false;
  // A hold redone in this edit is taken back by its Undo as undo() takes one, to come back with the next redo (review-746;
  // not read on the oracle: without it the Text fell to 4 rows for text that needs 6).
  const hold = unsettled?.lost ? unsettled : null; // any block's, as undo() takes it: a redo in one Text's edit can bring back another's
  const takeHold = () => { if (hold) { unsettled = null; holdUndone = { hold, json: redoStack.at(-1) }; } };
  if (ed.atMark) {
    if (ed.marks.length > 1) { ed.marks.pop(); to = ed.marks.at(-1); }
    else {
      to = undoStack.at(-1);
      if (!to) return;
      if (!hasText(ed, to)) { finishTextEdit(); undo(); return; }
      undoStack.pop();
      if (!textOnly(ed, to)) { redoStack.push(textSnap(ed, ed.ce.innerHTML, ed.area)); takeHold(); textOnOtherStep(ed, to); return; }
      fromPage = true;
      ed.marks = [to];
    }
  }
  const b = B(ed.sid, ed.bid), now = textSnap(ed, ed.ce.innerHTML, ed.area), height = textHeight(b), cols = [ed.area[1], ed.area[3]];
  redoStack.push(textRises.get(now) ?? now);
  takeHold();
  showTextStep(ed, to);
  // The text got shorter, so the rows fall (textFall). A step off the page's list has its rows already. So does a step to
  // other columns, a narrowing redone in this edit: it comes back as it was, 1/2/7/10 with 12 rows, not 1/2/6/8 with 9
  // (CAP-R2NARROWUNDO-A/B.json N, 15/15 alike).
  const lost = height - textHeight(b);
  if (lost > 0 && !fromPage && ed.area[1] === cols[0] && ed.area[3] === cols[1]) {
    const was = to;
    to = textFall(ed, now, was, lost, textHeight(b));
    showTextStep(ed, to);
    noteTextRise(ed, to, was, textHeight(b));
  }
  ed.marks[ed.marks.length - 1] = to;
  if (ed.marks.length === 1) { ed.before = to; ed.height0 = textHeight(b); }
  ed.atMark = true;
  updateUi();
}
// A step that leaves the page too short for the frame's scroll pulls it up, and the text bar and the caret go, the edit staying
// open; a Cmd+Shift+Z then brings the caret back, not the bar (CAP-Y2BAR.json, Heading 1, read twice: scroll 523 to 360). The
// same step with the frame at its top keeps both (CAP-Y2BAR2.json, read twice). Then the block takes presses as a block, with a
// grab cursor, and scrolling back brings nothing; a press on it closes the edit and leaves it selected (CAP-Y2BAR3.json, twice).
function textStepScrolled(ed, y0) {
  if (editing !== ed || ed.soft || y0 <= doc.scrollingElement.scrollHeight - win.innerHeight + 1) return;
  ed.barGone = true;
  blockEl(ed.bid).classList.remove('is-text-editing');
  // Chrome puts a caret back at the text's start on any key while none is set, so it goes again on each key let go until Cmd is.
  ed.caretGone = true;
  win.getSelection().removeAllRanges();
  renderTextBar();
}
function textRedo(ed) {
  const to = redoStack.at(-1);
  if (!to) return;
  const here = new Set(S(ed.sid).blocks.map((o) => o.id));
  // A block that comes back takes the selection, and the edit closes (CAP-Y2KEYS3.json).
  if (!hasText(ed, to) || JSON.parse(to).sections.find((o) => o.id === ed.sid).blocks.some((o) => !here.has(o.id))) { finishTextEdit(); redo(); return; }
  redoStack.pop();
  // Redone inside a text edit, an undone rule S hold comes back as with Redo outside one, and falls when let go
  // (CAP-R2EDITREDO-A/B.json X: Cmd+Z, double-click, Cmd+Shift+Z 1/2/7/15, Escape, Escape 1/2/5/15).
  if (holdUndone?.json === to) { unsettled = holdUndone.hold; holdUndone = null; }
  if (!textOnly(ed, to)) {
    undoStack.push(...ed.marks);
    if (!ed.atMark) undoStack.push(textSnap(ed, ed.ce.innerHTML, ed.area));
    textOnOtherStep(ed, to);
    return;
  }
  if (!ed.atMark) ed.marks.push(textSnap(ed, ed.ce.innerHTML, ed.area));
  showTextStep(ed, to);
  ed.atMark = false;
  updateUi();
}
function onTextInput(e) {
  const ed = editing;
  const b = B(ed.sid, ed.bid);
  // Typed into, a hold redone in this edit is dropped: the typing has set the rows, and the held lost rows would cut them
  // (review-746; not read on the oracle, the Text keeps its grown rows as on main).
  if (unsettled?.lost && unsettled.bid === ed.bid) unsettled = null;
  // Anything typed or changed: the steps undone are gone (CAP-Y2KEYS.json). Undo lights up.
  if (ed.atMark || redoStack.length) { ed.atMark = false; redoStack.length = 0; updateUi(); }
  const inline = ed.inline;
  ed.inline = null;
  if (e?.inputType) {
    joinOrStep(ed);
    if (e.inputType === 'insertParagraph') fmt.enterInHeading(doc, ed.ce, win.getSelection());
    if (e.inputType.startsWith('delete')) fmt.dropEndBreak(ed.ce, win.getSelection());
    autoLink(ed, e.inputType, e.data);
    // A typed " or ' curls, -- and --- make dashes, ... an ellipsis; not pasted, not in a Monospace block (text-smartpunct.js; ours).
    // The letters typed right after **words** turned Bold are plain (text-inlinemark.js).
    if (e.inputType === 'insertText') typePlain(ed.ce, win.getSelection(), inline, e.data);
    ed.smart = e.inputType === 'insertText' && !e.isComposing && smartPunctOn() ? smartType(doc, ed.ce, win.getSelection(), e.data) : null;
    // Closing **words**, *words*, _words_ or ~~words~~: Bold, Italic or Struck, the typed marks gone, a step of their own as
    // the list rule's (text-inlinemark.js; ours, not read). Smart punctuation off turns it off too.
    if (e.inputType === 'insertText' && !e.isComposing && smartPunctOn()) {
      const typed = ed.ce.innerHTML, done = typeMark(doc, ed.ce, win.getSelection(), e.data);
      if (done) { textStep(ed, typed, ed.area); ed.inline = done; ed.stepNext = true; }
    }
    // '- ', '* ', '1. ' or '> ' at a paragraph's start: a list or a quote, as the bar's buttons. The typed marks are a step of
    // their own, so Cmd+Z right after gives them back, and the next key starts a step (text-autolist.js; ours, not read).
    if (e.inputType === 'insertText' && e.data === ' ') {
      const typed = ed.ce.innerHTML, sel = win.getSelection(), kind = autoList(doc, ed.ce, sel);
      if (kind) { textStep(ed, typed, ed.area); fmt.toggleWrap(doc, ed.ce, sel, kind); ed.stepNext = true; }
    }
    // Enter carries a pending Strike to the next line, anything else ends it (CAP-E4FRESH.json).
    if (ed.strikeNext) {
      if (e.inputType === 'insertParagraph') ed.strikeNext.at = String(fmt.caretPlace(ed.ce, win.getSelection()));
      else {
        if (e.inputType === 'insertText' && e.data) fmt.markTyped(ed.ce, win.getSelection(), e.data.length, 'strike', ed.strikeNext.on);
        ed.strikeNext = null;
      }
    }
  }
  // Rows the text needs going up take up any spare rows first. Going down, the block gives up as many
  // rows as the text did, so spare rows stay spare: a new block's second row, or rows added by hand
  // (CAP-TEXTPUSH.json, CAP-TEXTPUSH2.json q1 and q2, CAP-TEXTPUSH3.json r6 and r11).
  const need = contentRows(b, ed.m), rows = ed.area[2] - ed.area[0];
  let next = need > ed.need ? Math.max(rows, need) : rows - (ed.need - need);
  // A delete that empties the text takes the undo's rows instead: less the height lost, rounded up, so an emptied Heading 1
  // can sit a row short (CAP-Y2REDOPULL.json, CAP-Y2REDOPULL2.json: 30 rows to 2, 4 reads; 3 rows by the rule above).
  if (e?.inputType?.startsWith('delete') && !ed.ce.textContent && need < ed.need) next = Math.min(next, Math.max(1, rows - Math.ceil((ed.prevHeight - textHeight(b) + ed.m.rg) / ed.m.pitch - 0.02)));
  ed.need = need;
  if (next !== rows) {
    if (S(ed.sid).blocks.includes(b)) for (const o of moveWithText(S(ed.sid), b, ed.area, next - rows)) setArea(blockEl(o.id), lay(o).area);
    drawRows(ed.sid);
    ed.area[2] = ed.area[0] + next;
    setArea(blockEl(ed.bid), ed.area);
    const ind = feEl(ed.sid).querySelector('.fe-indicator');
    if (ind) setArea(ind, ed.area);
  }
  ed.prevHtml = ed.ce.innerHTML;
  ed.prevArea = [...ed.area];
  ed.prevHeight = textHeight(b);
  clearTimeout(ed.saveTimer);
  if (bp === 'desktop') ed.saveTimer = setTimeout(() => textSave(ed), TEXT_SAVE);
}

// The oracle lays the section out while the text is still open, about 565 ms after the last key and not at each key: 565,
// 566, 569 and 580 ms after the last input, in a burst and with keys 400 ms apart (CAP-Y2DROPTIME.json, two runs each).
// What the close would do then happens there: the phone order turns and rule B1 gives rows back. Ours keeps the edit, its
// bar and its undo steps as they were (inferred: the capture sent nothing that closes the edit, but did not read its bar
// or steps). The close then compares with this, so the order turns once. Read on desktop with one burst; a second burst
// in the same edit, the phone view (ours waits for the close) and an undo after it (ours goes back to the step's order) are inferred.
const TEXT_SAVE = 565;
function textSave(ed) {
  if (editing !== ed) return;
  txPreview.end();
  const s = S(ed.sid), b = B(ed.sid, ed.bid);
  b.html = ed.ce.innerHTML;
  lay(b).area = [...ed.area];
  growRows(s);
  const base = ed.laid ?? ed.before, order = s.blocks.map((o) => o.id).join();
  editing = null; softening = true;
  followPhoneRows(base);
  softening = false; editing = ed;
  if (!same(lay(b).area, ed.area)) { ed.area = [...lay(b).area]; ed.prevArea = [...ed.area]; ed.need = contentRows(b, ed.m); setArea(blockEl(ed.bid), ed.area); }
  drawRows(ed.sid);
  if (s.blocks.map((o) => o.id).join() !== order) orderBlocksDom(ed);
  ed.laid = JSON.stringify(model);
}
// The section's blocks in the DOM in the model's order, the focus and the caret kept. The caret is kept as nodes and
// offsets: a Range collapses when the text's own block moves.
function orderBlocksDom(ed) {
  const fe = feEl(ed.sid), sel = win.getSelection();
  const kept = sel.rangeCount ? [sel.anchorNode, sel.anchorOffset, sel.focusNode, sel.focusOffset] : null;
  let at = fe.querySelector(':scope > .fe-block');
  for (const el of S(ed.sid).blocks.map((o) => fe.querySelector(`:scope > .fe-block[data-block-id="${o.id}"]`)).filter(Boolean)) {
    if (el === at) { do at = at.nextElementSibling; while (at && !at.matches('.fe-block')); } else fe.insertBefore(el, at);
  }
  if (doc.activeElement !== ed.ce) ed.ce.focus();
  if (kept && ed.ce.contains(kept[0]) && ed.ce.contains(kept[2])) sel.setBaseAndExtent(...kept);
}

// Text that grows or shrinks moves other blocks, in this view only (CAP-TEXTPUSH.json to CAP-TEXTPUSH7.json).
// Growing: blocks in shared columns whose bottom reaches the old end, and any block whose top is past
// it, all by the growth, no chains.
// Shrinking: only blocks starting below the new end move. Use the original
// columns for typing, undo and widening, including a deferred fall (rule S).
// The section takes the change of its lowest block.
function moveWithText(s, b, a, d, before = a) {
  const others = s.blocks.filter((o) => o.id !== b.id), lows = others.map((o) => o.layout[bp].area);
  const lowest = (own) => Math.max(own, ...lows.map((q) => q[2]));
  const low = lowest(a[2]);
  const was = others.map((o) => [...o.layout[bp].area]);
  if (d > 0) {
    // A Text in shared columns from the text's top or above to its old end exactly keeps its top and stretches (CAP-79ONTOP.json:
    // two Texts in the same place). A Button or Social Links there moves by the growth, its size kept, from the text's top and
    // from a row above it (CAP-R2ONTOP.json b, s, u); other types are inferred to move too. One going past the old end moves
    // (CAP-TEXTPUSH4.json s3, CAP-TEXTPUSH5.json t1).
    lows.forEach((q, k) => { if (q[0] > a[2] || (q[1] < a[3] && q[3] > a[1] && q[2] >= a[2])) { if (q[0] > a[0] || q[2] > a[2] || others[k].type !== 'text') q[0] += d; q[2] += d; } });
  } else if (d < 0) liftWithText(before, -d, lows);
  s.rows[bp] += lowest(a[2] + d) - low;
  return others.filter((o, k) => !same(o.layout[bp].area, was[k]));
}

function onTextSelection() {
  if (editing?.strikeNext && String(fmt.caretPlace(editing.ce, win.getSelection())) !== editing.strikeNext.at) editing.strikeNext = null;
  // With a menu open the bar is not redrawn, so its menu stays as it is; only the toggles' aria-checked follow.
  if (editing && !textMenu) renderTextBar(); else if (editing) syncToggles(textBar, editing.ce, win.getSelection(), editing.strikeNext);
}
function finishTextEdit() {
  const ed = editing;
  if (!ed) return;
  txPreview.end();
  closeLinkPopover();
  editing = null;
  clearTimeout(ed.saveTimer);
  doc.removeEventListener('selectionchange', onTextSelection);
  renderTextBar();
  const b = B(ed.sid, ed.bid);
  const height = textHeight(b);
  b.html = ed.ce.innerHTML;
  const left = win.getSelection();
  if (ed.ce.contains(left.anchorNode) && ed.ce.contains(left.focusNode)) selectionLeft.set(b.id, textPlace(ed.ce, left));
  lay(b).area = ed.area;
  growRows(S(ed.sid));
  feEl(ed.sid).style.gridAutoRows = '';
  renderSectionDom(ed.sid);
  commitTextSteps(ed, height);
}
function commitTextSteps(ed, height) {
  const now = JSON.stringify(model);
  // A step can look like where the edit ended (Bold, then Clear Formatting): it's still a step (CAP-E4SCORE.json).
  const steps = ed.marks.at(-1) === now ? ed.marks.slice(0, -1) : ed.marks;
  const heights = steps.map((m, k) => (k ? ed.stepHeights?.get(m) : ed.height0));
  for (let k = steps.length - 1; k >= 0; k--) {
    const lost = (heights[k + 1] ?? height) - heights[k];
    if (lost > 0) { const full = steps[k]; steps[k] = textFall(ed, steps[k + 1] ?? now, full, lost, heights[k]); noteTextRise(ed, steps[k], full, heights[k]); }
  }
  for (const m of steps.slice(0, -1)) undoStack.push(m);
  // What Cmd+Z took stays for Redo after the edit closes (CAP-Y2KEYS.json).
  const undone = [...redoStack], made = stepsMade;
  commit(steps.at(-1) ?? ed.before, `Edited text in ${ed.bid}`, false, ed.laid ?? steps.at(-1) ?? ed.before);
  if (stepsMade > made) textStepSel(undoStack); // its Undo and Redo bring no selection back (undo-select.js)
  redoStack.push(...undone.slice(redoStack.length));
  updateUi();
  return now;
}
// The text stays open and holds the keys, with no bar and the block's toolbar back. What was typed is in the model now.
function softenTextEdit() {
  const ed = editing, b = B(ed.sid, ed.bid), height = textHeight(b);
  closeLinkPopover();
  b.html = ed.ce.innerHTML;
  lay(b).area = [...ed.area];
  growRows(S(ed.sid));
  editing = null; // The phone order follows now: this is the edit's close
  clearTimeout(ed.saveTimer);
  softening = true;
  commitTextSteps(ed, height);
  softening = false;
  // From after the commit's phone order turn: else the close takes the turn alone as one more undo step, which the oracle
  // doesn't have (CAP-R2ONTOP.json: its first Cmd+Z after a let go is ours' second).
  let now = JSON.stringify(model);
  // The commit can give rows back (A2, CAP-A2SHRINKB1): the open text takes them, and the edit goes on from
  // there, or the close puts them back and turns the phone order once more.
  if (!same(lay(b).area, ed.area)) { ed.area = [...lay(b).area]; setArea(blockEl(ed.bid), ed.area); now = JSON.stringify(model); }
  // The section draws the rows the commit left, given back ones too: 7 after one Escape, not the edit's 8 (CAP-Y2SOFTROWS.json, two runs).
  drawRows(ed.sid);
  editing = ed;
  Object.assign(ed, { soft: true, before: now, laid: null, marks: [now], atMark: true, lastInput: 0, prevHtml: b.html, prevArea: [...ed.area], height0: height, prevHeight: height });
  blockEl(ed.bid).classList.remove('is-text-editing');
  renderTextBar();
  placeToolbar();
  placeBlockPanel();
}

// Alt+Enter while writing (ours, not read on the oracle): the words after the caret go to a new Text right under this one, in
// its columns, both sized to their words and the blocks below moved down as a growing text moves them. One undo step, after
// the step of what was typed; the caret goes to the new Text's start. A locked Text, or one in a stack, is held.
function splitTextAtCaret() {
  const ed = editing, { sid } = ed, s = S(sid), b = B(sid, ed.bid), ws = win.getSelection();
  if (b.locked) { note(sayLocked()); return; }
  if (parentStack(sid, b.id) || !ws.rangeCount || !ed.ce.contains(ws.anchorNode)) return;
  const r = ws.getRangeAt(0).cloneRange();
  r.collapse(true);
  r.setStart(ed.ce, 0);
  const [head, tail] = splitHtml(ed.ce.innerHTML, r.toString().length, doc);
  if (!head || !tail) return;
  finishTextEdit();
  const before = JSON.stringify(model), a = lay(b).area, span = a[2] - a[0], other = bp === 'desktop' ? 'mobile' : 'desktop';
  b.html = head;
  const nb = renewIds(JSON.parse(JSON.stringify(b)), `text-${Date.now().toString(36)}`);
  nb.html = tail;
  lay(nb).area = [a[2], a[1], a[2] + 1, a[3]];
  s.blocks.splice(s.blocks.indexOf(b) + 1, 0, nb);
  renderSectionDom(sid);
  const m = measure(feEl(sid)), up = contentRows(b, m), down = contentRows(nb, m);
  s.blocks.splice(s.blocks.indexOf(nb), 1);
  if (up + down > span) moveWithText(s, b, a, up + down - span);
  a[2] = a[0] + up;
  lay(nb).area = [a[2], a[1], a[2] + down, a[3]];
  lay(nb).z = Math.max(0, ...s.blocks.map((o) => lay(o).z)) + 1;
  // The other view: under the old Text too, or where the phone stack puts it while it follows the desktop.
  const o = b.layout[other].area, h = o[2] - o[0];
  if (other === 'mobile' && s.phoneFollows) followNewBlock(s, nb);
  else {
    for (const q of s.blocks) { const qa = q.layout[other].area; if (q !== b && qa[0] >= o[2]) q.layout[other].area = [qa[0] + h, qa[1], qa[2] + h, qa[3]]; }
    nb.layout[other].area = [o[2], o[1], o[2] + h, o[3]];
  }
  s.blocks.splice(s.blocks.indexOf(b) + 1, 0, nb);
  for (const v of ['desktop', 'mobile']) s.rows[v] = Math.max(s.rows[v], ...s.blocks.map((q) => q.layout[v].area[2] - 1));
  renderSectionDom(sid);
  commit(before, `Split ${b.id} into ${nb.id}`);
  startTextEdit(sid, nb.id);
  if (editing?.bid !== nb.id) return;
  const at = doc.createRange();
  at.selectNodeContents(editing.ce.querySelector('h1, h2, h3, h4, p, pre') ?? editing.ce);
  at.collapse(true);
  ws.removeAllRanges();
  ws.addRange(at);
}
// Alt+J (ours): the selected Texts, top to bottom, into the first one picked, each paragraph's style and marks kept; the others
// go and it grows to its words, moving the blocks below. One undo step. False when the selection isn't Texts alone.
function joinTexts() {
  const { sid } = sel, s = S(sid), list = [sel.bid, ...sel.more].map((id) => B(sid, id));
  if (list.some((b) => b?.type !== 'text' || parentStack(sid, b.id))) return false;
  if (anyLocked(list)) { note(sayLocked()); return true; }
  const before = JSON.stringify(model), keep = list[0];
  keep.html = joinHtml([...list].sort((p, q) => lay(p).area[0] - lay(q).area[0] || lay(p).area[1] - lay(q).area[1]).map((b) => b.html));
  for (const b of list.slice(1)) removeOne(sid, b.id);
  select({ sid, bid: keep.id });
  renderSectionDom(sid);
  const a = lay(keep).area, d = contentRows(keep, measure(feEl(sid))) - (a[2] - a[0]);
  if (d > 0) { moveWithText(s, keep, a, d); a[2] += d; renderSectionDom(sid); }
  commit(before, `Joined ${list.length} texts into ${keep.id}`);
  return true;
}

// Cmd+Alt+digit or Cmd+Alt+M with Texts picked and none written in: every paragraph of each picked Text takes the style, in one
// undo step; a Text whose words now need more rows grows, the blocks under it moving as when typing. Others are left out.
function styleTexts(style) {
  const { sid } = sel, list = [sel.bid, ...(sel.more || [])].map((id) => B(sid, id)).filter((b) => b?.type === 'text');
  if (!list.length) return false;
  const before = JSON.stringify(model), s = S(sid);
  for (const b of list) b.html = styleHtml(b.html, style);
  renderSectionDom(sid);
  const m = measure(feEl(sid));
  for (const b of [...list].filter((o) => !parentStack(sid, o.id)).sort((p, q) => lay(p).area[0] - lay(q).area[0])) {
    const a = lay(b).area, d = contentRows(b, m) - (a[2] - a[0]);
    if (d > 0) { moveWithText(s, b, a, d); a[2] += d; renderSectionDom(sid); }
  }
  const label = `Set ${list.length} block${list.length === 1 ? '' : 's'} to ${styleName(style)}`;
  commit(before, label);
  if (JSON.stringify(model) !== before) removedNote.show(label);
  return true;
}

// Redo of a step that fell gives back the rows it had only if the text needs them (CAP-Y2KEYS3.json, CAP-Y2KEYS4.json).
const textRises = new Map();
const noteTextRise = (ed, short, full, height) => {
  const rows = (j) => { const a = JSON.parse(j).sections.find((o) => o.id === ed.sid).blocks.find((o) => o.id === ed.bid)?.layout[bp].area; return a ? a[2] - a[0] : Infinity; };
  if (rows(short) < Math.ceil((height + ed.m.rg) / ed.m.pitch - 0.02)) textRises.set(short, full);
};
// Going back over a step that made the text taller: the old text comes back and the rows fall by rule U2 (refit 2 of
// rule U on oracle-measured heights, CAP-Y2HEIGHTS.json): starting from most = max(rows, then, need(height + lost)) —
// the larger of the block's current rows, the step's rows, and the rows the text before the Cmd+Z filled, so a prior
// 1-row shortage does not accumulate while spare rows stay — subtract the rows the lost height spans,
// ceil((lost + gap) / pitch - 0.02), one row at least. A wrapped line lost under a row with the same paragraphs keeps at
// least min(most, need(height)) (CAP-Y2KEYS6.json, CAP-Y2KEYS8.json, CAP-Y2KEYS9.json: Heading 4 back to abc keeps 2
// rows). Spare rows are not given back (CAP-TEXTPUSH2.json q8, CAP-TEXTPUSH5.json t13 and t14, CAP-TEXTPUSH6.json v7
// and v8, CAP-Y2KEYS3.json to CAP-Y2KEYS7.json). Fitted in scripts/cases/text/y2-undo-rows-fit.mjs on CAP-Y2SCORE,
// CAP-Y2HEAD, CAP-Y2KEYS9, CAP-Y2UNDOROWS and CAP-Y2UNDOROWS2 (218 of 218 seen rows); holds 21 of 21 fresh (10 of 10
// undo, 0 unsteady; rival U1 13 of 21, 2 of 10 undo) on unseen Heading 2 lengths in CAP-Y2UNDOROWS3.json.
// When a typing burst adds a paragraph and text and grows a fitted block by one row, keep the saved layout if both versions fit.
// The shrink rule can take an extra row with the gap, and it cannot reliably reverse the push around neighboring blocks.
// Undo of a blank paragraph takes the measured fall (CAP-Y2KEYS4.json I, CAP-Y2KEYS5.json M).
const textBlocksIn = (html) => (html.match(/<\/(p|h[1-4]|pre|li)>/g) ?? []).length;
// The characters a text holds, a break between paragraphs counted as one.
const textChars = (html) => {
  const paras = [...html.matchAll(/<(p|h[1-6]|pre|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((o) => o[2].replace(/<[^>]+>/g, '').replace(/&[^;\s]+;/g, 'x'));
  return paras.reduce((n, t) => n + t.length, 0) + Math.max(0, paras.length - 1);
};
function textFall(ed, live, target, lost, height) {
  const m = JSON.parse(live), s = m.sections.find((o) => o.id === ed.sid), b = s.blocks.find((o) => o.id === ed.bid);
  const t = JSON.parse(target).sections.find((o) => o.id === ed.sid)?.blocks.find((o) => o.id === ed.bid);
  if (!b || !t) return target;
  const a = b.layout[bp].area, rows = a[2] - a[0], then = t.layout[bp].area, thenRows = then[2] - then[0];
  const need = (h) => Math.max(1, Math.ceil((h + ed.m.rg) / ed.m.pitch - 0.02));
  const addedBlocks = textBlocksIn(b.html) - textBlocksIn(t.html), same = addedBlocks === 0;
  if (addedBlocks === 1 && lost < ed.m.pitch && rows === thenRows + 1 && rows === need(height + lost) && thenRows === need(height)
      && textChars(b.html) - textChars(t.html) > addedBlocks) return target;
  const most = Math.max(rows, thenRows, need(height + lost));
  let next = Math.max(1, most - Math.ceil((lost + ed.m.rg) / ed.m.pitch - 0.02));
  if (lost < ed.m.pitch && same) next = Math.max(next, Math.min(most, need(height)));
  moveWithText(s, b, a, next - rows);
  a[2] = a[0] + next;
  b.html = t.html;
  return JSON.stringify(m);
}

// ---------- panel ----------
function updateUi() {
  removedNote.check();
  // Layers and Add Block close when their section is removed or undone away, else a pick acts on a gone section.
  if (!layersPanel.hidden) { if (S(layersPanel.dataset.sid)) renderLayersPanel(); else layersPanel.hidden = true; }
  if (!addMenu.hidden && !S(addMenu.dataset.sid)) closeAddMenu();
  const typing = !!editing && (!editing.atMark || editing.marks.length > 1); $('undo').disabled = !undoStack.length && !typing;
  nameSteps($('undo'), $('redo'), undoStack, redoStack, typing && `Edited text in ${editing.bid}`); // step-labels.js
  // Words typed but not yet in the model count too: else Save stays off while typing on a saved page.
  const dirty = isDirty(); $('save').disabled = !dirty; document.title = tabTitle(pageTitle(), dirty); // page-rename.js
  autoSave?.watch(`${stepsMade}/${undoRuns}/${undoStack.length}/${redoStack.length}`); // auto-save.js
  // The oracle's status line stays "Page · Published" with unsaved changes; only Save
  // turns on (parity/findings/EXIT.json). A page made in the Pages menu reads Not Published (page-list.js pageStatus).
  $('page-state').textContent = document.body.classList.contains('is-preview') ? 'Previewing' : saveConflict?.note() || pageStatus(page); showPageName(); // save-conflict.js
  renderPanel();
  if (editSid) renderSectionPanel();
  renderBlockPanel();
  placeToolbar();
  changes.refresh(); // Changes: the rings follow every step and clear on Save (changes-view.js)
  animMarks.redraw(); // Animations: the marks follow every step, Site Styles too (anim-badges.js; drawn again only on a change)
  blockNotes.refresh(); // the Notes list follows every step (block-notes.js)
  placeChrome();
  placePhoneLines();
  sectionOutline?.refresh();
  pageMap?.draw();
  pageCheck?.refresh();
  altList?.refresh();
}

function renderPanel() {
  if (!doc) return;
  const parts = [];
  if (sel) {
    const s = S(sel.sid);
    const b = B(sel.sid, sel.bid);
    const L = lay(b);
    const [r0, c0, r1, c1] = L.area;
    parts.push(`<div class="group"><h3 data-dev>Block</h3><dl data-dev>
      <dt>Id</dt><dd>${escapeHtml(b.id)}</dd>
      <dt>Type</dt><dd>${escapeHtml(b.type)}</dd>
      <dt>Layout</dt><dd>${bp}</dd>
      <dt>grid-area</dt><dd>${L.area.join(' / ')}</dd>
      <dt>Size</dt><dd>${c1 - c0} cols, ${r1 - r0} rows</dd>
      <dt>z-index</dt><dd>${L.z}</dd>
    </dl>
    </div>`);
    // Move Forward and Backward, Move Up and Down, Align Vertically, Add Block and the group
    // actions live where the oracle has them: the block and group toolbars and the section chrome.

  } else {
    parts.push(`<div class="group" data-dev><h3>Page</h3><p class="hint">Click a block to select it. Drag to move. Pull a handle to resize. Double-click text to edit. Arrow keys move one cell. Esc cancels, Cmd+Z undoes.</p></div>`);
  }
  // data-dev marks readouts for developers; the inventory (scripts/inventory.mjs) skips them.
  parts.push(`<div class="group" data-dev><h3>Activity</h3><pre class="log">${escapeHtml(notes.join('\n')) || 'Nothing yet'}</pre></div>`);
  panel.innerHTML = parts.join('');
}

// Add Block (U5, T13) keeps the measured sizes from parity/findings/T13.json on both layouts.
const pageTitle = () => model?.title || 'Page', showPageName = bindPageName(document.querySelector('.page-name'), { title: pageTitle }); // page-rename.js
const renameTitle = (t) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); model.title = t; commit(before, 'Renamed the page'); }; // the Pages menu's Rename Page, a site page
const STANDIN_TYPES = ['Quote', 'Newsletter', 'Chart', 'SoundCloud', 'Flickr', 'Instagram']; // their content follows the width (STANDINS.json)
// The stand-ins with a phone height of their own: PHONE_HEIGHTS in render.js.
const PHONE_ROW = 24; // a phone row's least height, as render.js draws the grid
// The height the oracle's content draws on desktop at each width in columns, [least columns, height], widest first: measurements
// only (CAP-X6DESKROWS.json). Summary's moves between sessions (CAP-X6STEPS.json read 14 rows at 17 columns, this 11), and its
// height past 18 columns is unread, so 18's stands.
const DESK_HEIGHT = {
  'Pricing Plan': [[17, 380.1], [10, 405.1], [7, 430.1], [0, 455.1]],
  Newsletter: [[11, 253.5], [8, 276], [0, 371.9]],
  Bandsintown: [[15, 423], [13, 535], [11, 731], [8, 815], [7, 927], [6, 1151], [0, 1319]],
  Summary: [[18, 427], [17, 407], [16, 431], [15, 411], [14, 391], [13, 735], [12, 699], [11, 680], [10, 659], [9, 1624], [0, 1332]],
  Scheduling: [[0, 680]],
};
const deskHeight = (label, cols) => DESK_HEIGHT[label]?.find(([c]) => cols >= c)?.[1];
// A Pricing Plan with Elements off: less its parts (CAP-T12PRESS-E.json: 6 columns take 12 rows with all on, 8 with no Description).
const deskNeed = (b, cols) => (b.label === 'Pricing Plan' && standinPanelOf(b) ? planHeight(b, deskHeight(b.label, cols)) : deskHeight(b.label, cols));
const ADD_TYPES = [
  ['Text', 8, 2, () => ({ type: 'text', html: '<p style="white-space:pre-wrap;" data-rte-preserve-empty="true"></p>' })],
  ['Image', 6, 6, () => ({ type: 'image', alt: '', empty: true, mode: 'fit' })],
  ['Button', 6, 2, () => ({ type: 'button', label: 'Learn more' })],
  ['Video', 8, 8, () => ({ type: 'video' })],
  // A new form's fields (FORMADD.json).
  ['Form', 9, 16, () => ({ type: 'form', button: 'Submit', formName: `${pageTitle()} Form`, fields: [{ kind: 'name', label: 'Name', parts: ['First Name(required)', 'Last Name(required)'] }, { kind: 'email', label: 'Email(required)', signup: 'Sign up for news and updates' }, { kind: 'text', label: 'Subject(required)' }, { kind: 'textarea', label: 'Message(required)' }] })],
  ['Accordion', 8, 8, () => ({ type: 'accordion', items: [1, 2, 3].map((n) => ({ title: `Accordion Item ${n}`, description: ACCORDION_DESCRIPTION })) })],
  ['Shape', 6, 6, () => ({ type: 'shape', radius: '0' })],
  ['Scrolling', 24, 2, () => ({ type: 'scrolling', text: 'Dream it 〰️', items: [...SCROLL_ITEMS], size: 1.5, wave: 0 })],
  ['Line', 4, 1, () => ({ type: 'line' })],
  ['Upright Line', 1, 4, () => ({ type: 'line', lineDir: 'upright' })], // ours (line-vertical.js): found by Add Block's search, no tile
  ['Map', 8, 12, () => ({ type: 'map' })],
  ['Social Links', 4, 2, () => ({ type: 'social', align: 'center' })],
  // From the menu search (parity/findings/T10.json): Code 4 by 6, Embed 8 by 8.
  ['Code', 4, 6, () => ({ type: 'code', html: CODE_STARTER })],
  ['Embed', 8, 8, () => ({ type: 'embed' })],
  ['Markdown', 4, 6, () => ({ type: 'markdown', text: '' })], // CAP-T10PRE.json
  // Not built yet (T11, T12): a stand-in of the size the oracle gives (parity/findings/U5.json sizes).
  ...Object.entries(STANDINS) // block-kind.js: the same list names a stand-in on its pill and its gridcell
    .map(([name, [w, h]]) => [name, w, h, () => ({ type: 'shape', fill: '#d9d4ca', radius: '0', label: name, ...(STANDIN_TYPES.includes(name) ? { standin: name.toLowerCase() } : {}), ...(PHONE_HEIGHTS[name] ? { phoneHeight: phoneHeightAt(name, 8) } : {}) })]),
];
// A new block whose phone height isn't its desktop height (CAP-TURNTEST.json p6, CAP-X6FLOORSPHONE.json, CAP-T14CONTROL.json, CAP-T14LAND.json, CAP-T14HEIGHTS2.json).
// Calendar and Pricing Plan too, a rule and not late content: the same rows from 1 s to 111 s (CAP-68CAL.json, CAP-68PRICE.json, CAP-68PULL.json).
const PHONE_ROWS = { Accordion: 5, Scheduling: 5, Flickr: 5, SoundCloud: 5, Archive: 8, Calendar: 15, 'Pricing Plan': 10 };
// A new block lands by how far its section's top sits above the frame; past the section's last row it lands on
// row 1, and the frame goes so the block's middle is at its middle, or as near as the page allows (CAP-T14FRAME.json,
// CAP-T14FRAME2.json, CAP-T14PLACE.json, CAP-T14BACK.json: inferred, on predictions). Read on desktop only, so the
// phone view stays on row 1.
let landedPast = false;
function landingRow(s) {
  const el = sectionEl(s.id), fe = feEl(s.id);
  if (bp !== 'desktop' || !el || !fe) return 1;
  const above = -el.getBoundingClientRect().top, row = 1 + Math.max(0, Math.floor(above / measure(fe).pitch));
  if (row <= s.rows.desktop) return row;
  landedPast = true;
  return 1;
}
// After the new block is drawn.
function frameToLanded(bid, inserted = false) {
  if (inserted) {
    landedPast = false;
    const box = blockEl(bid)?.getBoundingClientRect();
    // Bring a low insert into writing position, with room above it for the toolbar.
    if (box && (box.top < 0 || box.top > win.innerHeight * 0.6 || box.bottom > win.innerHeight - 88)) win.scrollBy({ top: box.top - 88, behavior: 'instant' });
    return;
  }
  if (!landedPast) return;
  landedPast = false;
  const c = blockEl(bid)?.getBoundingClientRect();
  if (c) win.scrollBy({ top: c.top + c.height / 2 - win.innerHeight / 2, behavior: 'instant' });
}
// A new Line sits in the middle of its block, in each view (CAP-U4LINE.json).
const NEW_ALIGN = { Line: 'center', 'Upright Line': 'center', Shape: 'center', Image: 'center' }; // CAP-S3ALIGN.json start, CAP-75IMAGE3.json
// Several dropped files: every block added at the landing cell first, so each takes its phone place after the one
// before it, then each filled and placed. Placed one by one, a block moved to the drop cell no longer sits where the
// next one lands, and the next goes ahead of it on the phone and in the section's order (picture-drop.js, text-drop.js).
function addInDropOrder(sid, kinds, fills) {
  const ids = [];
  for (const kind of kinds) {
    if (!addBlock(sid, kind)) return null;
    const b = B(sid, sel.bid);
    b.id = `${b.id}-${ids.length}`;
    ids.push(b.id);
  }
  ids.forEach((id, n) => fills[n](B(sid, id), S(sid), bp));
  return ids;
}
// after: selected ids for a desktop menu insert, [] to append. Other
// placements start at the measured landing cell on both grids.
function addBlock(sid, name, after = null) {
  const s = S(sid);
  if (s.locked) { sayHeld(); return false; }
  if (after?.length && lockedParent(s.blocks, after)) { note(sayLocked(document, LOCK_NOTE)); return false; }
  const [, w, h, make] = ADD_TYPES.find((t) => t[0] === name);
  const id = `${name.toLowerCase().replace(/ /g, '-')}-${Date.now().toString(36)}`;
  // Phone (L3.json, CAP-NEWORDER*.json): the new block takes its place in the phone stack by
  // size, and the blocks after it move down by its height.
  const stack = [...s.blocks].sort((p, q) => p.layout.mobile.area[0] - q.layout.mobile.area[0] || p.layout.mobile.area[1] - q.layout.mobile.area[1]);
  const row = landingRow(s);
  const slot = s.phoneFollows ? 0 : bp !== 'mobile' && keepsOwn(s) ? stack.length : s.phoneFollows === false && s.phoneStop === 'overlap' && phoneOverlaps(s) ? stoppedSlot(stack, w, h, [row, 2]) : newBlockSlot(stack, w, h, [row, 2]);
  const mobileEnd = slot ? Math.max(...stack.slice(0, slot).map((b) => b.layout.mobile.area[2])) : 1;
  const phoneH = PHONE_ROWS[name] ?? h;
  const at = NEW_ALIGN[name] ?? 'flex-start';
  const zTop = (bpName) => Math.max(0, ...s.blocks.map((b) => b.layout[bpName].z)) + 1;
  const block = { id, ...make(), layout: {
    desktop: { area: [row, 2, row + h, 2 + w], z: zTop('desktop'), justify: at, align: at },
    mobile: { area: [mobileEnd, 2, mobileEnd + phoneH, 10], z: zTop('mobile'), justify: at, align: at },
  } };
  if (after) insertAfter(s.blocks, block, after, 'desktop', LAST_LINE.desktop);
  if (model.scaleLockNew) block.scaleLock = { design: true, pose: true }; // once the Scale link was switched on (scale-link.js)
  if (s.phoneFollows) followNewBlock(s, block);
  else for (const b of stack.slice(slot)) {
    const a = b.layout.mobile.area;
    b.layout.mobile.area = [a[0] + phoneH, a[1], a[2] + phoneH, a[3]];
  }
  s.blocks.push(block);
  // The blocks that moved down can grow the phone section too (CAP-PHONE.json: 10 to 11 rows).
  for (const bpName of ['desktop', 'mobile']) s.rows[bpName] = Math.max(s.rows[bpName], ...s.blocks.map((b) => b.layout[bpName].area[2] - 1));
  sel = { sid, bid: id };
  return true;
}

// Cmd+D (KEYS2): the copy is one row down and one column right on desktop, the same
// size, on top; on phones it goes right below the original and later blocks move down.
// A child goes from its stack; the stack keeps its area and goes with its last child (S3.json children).
function removeOne(sid, bid) {
  const s = S(sid), stack = parentStack(sid, bid);
  if (!stack) { s.blocks = s.blocks.filter((o) => o.id !== bid); return; }
  stack.children = stack.children.filter((c) => c.id !== bid);
  if (!stack.children.length) s.blocks = s.blocks.filter((o) => o !== stack);
}
// Every block of ids copied, the copies selected as a group (group-dup.js).
function duplicateSel(sid, ids) { sel = duplicateGroup(sid, ids, (id, suffix) => { duplicateBlock(sid, id, suffix); return sel.bid; }); }
// Cmd+Shift+D: the selection copied as Cmd+D does (phone places alike), then moved, as one, to the free place beside it on
// desktop (duplicate-beside.js). A stack's child keeps Cmd+D's copy: false.
function duplicateBeside() {
  const sid = sel.sid, s = S(sid), ids = [sel.bid, ...(sel.more || [])];
  if (ids.some((id) => !B(sid, id) || parentStack(sid, id))) return false;
  const before = JSON.stringify(model), rows = s.rows.desktop;
  const areas = ids.map((id) => B(sid, id).layout.desktop.area.slice()), box = boxOf(areas), to = besideArea(box, s.blocks, LAST_LINE.desktop);
  const dr = to[0] - box[0], dc = to[1] - box[1];
  duplicateSel(sid, ids);
  const copies = [sel.bid, ...(sel.more || [])].map((id) => B(sid, id));
  copies.forEach((c, n) => { const a = areas[n]; c.layout.desktop.area = [a[0] + dr, a[1] + dc, a[2] + dr, a[3] + dc]; });
  s.rows.desktop = Math.max(rows, ...copies.map((c) => c.layout.desktop.area[2] - 1));
  renderSectionDom(sid);
  commit(before, 'Duplicated beside');
  return true;
}
// A group's copies share a millisecond, so each takes its own suffix, as pasteBlocks does.
function duplicateBlock(sid, bid, suffix = '') {
  const s = S(sid);
  const orig = B(sid, bid);
  const copy = JSON.parse(JSON.stringify(orig));
  renewIds(copy, `${orig.type}-${Date.now().toString(36)}${suffix}`);
  // A child's copy lands right after it, selected (S3.json children).
  const stack = parentStack(sid, bid);
  if (stack) {
    stack.children.splice(stack.children.indexOf(orig) + 1, 0, copy);
    sel = { sid, bid: copy.id };
    return;
  }
  copy.layout.desktop.area = dupArea(copy.layout.desktop.area, LAST_LINE.desktop); // the box pointing at Duplicate drew (paste-ghost.js)
  copy.layout.desktop.z = Math.max(...s.blocks.map((b) => b.layout.desktop.z)) + 1;
  // A section built here, on desktop: the copy goes last on the phone with its source's z + 1, even if
  // another block has that z (CAP-A2EDITS n, CAP-A2ROUND1 e).
  if (bornHere(s) && bp !== 'mobile') {
    const end = Math.max(...s.blocks.map((b) => b.layout.mobile.area[2]));
    copy.layout.desktop.z = orig.layout.desktop.z + 1;
    copy.layout.mobile.z = orig.layout.mobile.z + 1;
    copy.layout.mobile.area = [end, copy.layout.mobile.area[1], end + copy.layout.mobile.area[2] - copy.layout.mobile.area[0], copy.layout.mobile.area[3]];
    s.blocks.push(copy);
    for (const bpName of ['desktop', 'mobile']) s.rows[bpName] = Math.max(s.rows[bpName], copy.layout[bpName].area[2] - 1);
    sel = { sid, bid: copy.id };
    return;
  }
  const m = orig.layout.mobile.area;
  const h = m[2] - m[0];
  for (const b of s.blocks) {
    const a = b.layout.mobile.area;
    if (b !== orig && a[0] >= m[2]) b.layout.mobile.area = [a[0] + h, a[1], a[2] + h, a[3]];
  }
  copy.layout.mobile.area = [m[2], m[1], m[2] + h, m[3]];
  copy.layout.mobile.z = Math.max(...s.blocks.map((b) => b.layout.mobile.z)) + 1;
  s.blocks.splice(s.blocks.indexOf(orig) + 1, 0, copy);
  for (const bpName of ['desktop', 'mobile']) s.rows[bpName] = Math.max(s.rows[bpName], copy.layout[bpName].area[2] - 1);
  sel = { sid, bid: copy.id };
}

// Copy and Paste of blocks (U11). The oracle's clipboard did not reach the page in the probe, so
// the place is ours: the same grid area in any section, one row and one column on while that
// area is taken, at the bottom of the phone layout.
// The clip outlasts leaving the page and coming back, as on the oracle (CAP-U11RELOAD.json): ours keeps it in the browser.
// The oracle's read held its clip in the capture tool, not the real clipboard: that a real clipboard keeps it is inferred.
let transformClip = null;
let designClip = null; // Copy Properties > Design (design-clip.js), kept in this editor session
function selBlocks(pick = sel) { return pick ? [pick.bid, ...(pick.more || [])].map((id) => B(pick.sid, id)) : []; }
// pick: the blocks to remove, the selection unless told (the block menu's group, menuIds()).
const removeSel = (cut, pick = sel) => anyLocked(selBlocks(pick)) ? note(sayLocked()) : removeSelection(pick, { snapshot: () => JSON.stringify(model), removeOne, unselect: () => { sel = null; }, render: renderSectionDom, commit, removed: (t) => removedNote.show(t) }, cut);
let pasteWait = null; // Cmd+V's fallback, until its paste event comes
let placeNext = false; // the paste event that came was Cmd+Shift+V's: the block clip pastes in place
// When Cmd+V's fallback last pasted the clip. That key's own paste event, come late (after the next turn), finds the clip
// pasted already and does not paste it twice.
let pasteFell = -Infinity;
function copyBlocks(d = document) {
  const clip = [sel.bid, ...(sel.more || [])].map((id) => JSON.parse(JSON.stringify(B(sel.sid, id))));
  writeClip(clip);
  markClipboard(d, clip);
}
function pasteClipTo(sid, place = false) {
  const before = JSON.stringify(model);
  pasteBlocks(sid, null, place);
  renderSectionDom(sid);
  commit(before, place ? PLACE_STEP : 'Pasted a block');
}
// Paste Earlier Copy's pick (clip-history.js): copy n of the last copies becomes the current one and pastes as Paste does
// on the menu it came from: the block menu steps down while cells are taken, the section menu puts it at the pointer's cell.
function pasteEarlier(n) {
  const { sid: here, cell } = contextMenu.dataset, clip = clipHistory()[n], sid = here || sel?.sid;
  arrangeMenu.hidden = true; contextMenu.hidden = true; subClosed();
  if (!clip || !S(sid)) return;
  writeClip(clip);
  markClipboard(document, clip);
  const before = JSON.stringify(model);
  pasteBlocks(sid, here ? cell.split(',').map(Number) : null);
  renderSectionDom(sid);
  commit(before, 'Pasted an earlier copy');
}
// place: Paste in Place, the clip's own areas on top of the section's blocks, no step (paste-place.js).
function pasteBlocks(sid, cell = null, place = false) {
  const s = S(sid), clip = readClip();
  // The step while cells are taken, Paste here's cell, or in place: the areas the box pointing at the row drew (paste-ghost.js).
  const areas = pasteAreas(clip, s.blocks, cell, { rows: s.rows.desktop, lastLine: LAST_LINE.desktop, place });
  const ids = clip.map((src, n) => {
    const copy = JSON.parse(JSON.stringify(src));
    renewIds(copy, `${src.type}-${Date.now().toString(36)}-${n}`);
    copy.layout.desktop.area = areas[n];
    const m = copy.layout.mobile.area;
    const top = Math.max(1, ...s.blocks.map((b) => b.layout.mobile.area[2]));
    copy.layout.mobile.area = [top, m[1], top + m[2] - m[0], m[3]];
    for (const bpName of ['desktop', 'mobile']) {
      // A section built here, on desktop: its source's z + 1, as a copy does (CAP-A2ROUND2 c, 3 reads).
      copy.layout[bpName].z = !place && bornHere(s) && bp !== 'mobile' ? src.layout[bpName].z + 1 : Math.max(0, ...s.blocks.map((b) => b.layout[bpName].z)) + 1;
      s.rows[bpName] = Math.max(s.rows[bpName], copy.layout[bpName].area[2] - 1);
    }
    s.blocks.push(copy);
    return copy.id;
  });
  sel = { sid, bid: ids[0], ...(ids.length > 1 ? { more: ids.slice(1) } : {}) };
}
const TRANSFORM_KEYS = [...DESIGN_FIELDS.map(([k]) => k), 'ox', 'oy']; // Anchor goes with them (CAP-L6ROWS.json)
// Copy Properties, Transforms: the values of the Design tab's Transforms group. The oracle has one
// clip: copying transforms drops copied animations and the other way round (CAP-COPYANIM.json).
function copyTransforms() {
  animClip = null; designClip = null;
  const d = B(sel.sid, sel.bid).design || {};
  transformClip = Object.fromEntries(TRANSFORM_KEYS.filter((k) => k in d).map((k) => [k, d[k]]));
}
function pasteTransforms(sid, ids) {
  for (const id of ids) {
    const b = B(sid, id);
    const d = { ...(b.design || {}) };
    for (const k of TRANSFORM_KEYS) delete d[k];
    Object.assign(d, transformClip);
    if (Object.keys(d).length) b.design = d; else delete b.design;
  }
}
// Paste Properties > Design on these blocks, one undo step, nothing refitted; the note says how many took it.
function pasteDesignOn(sid, ids, how) {
  const before = JSON.stringify(model), took = ids.filter((id) => pasteDesign(B(sid, id), designClip)).length;
  if (took) { renderSectionDom(sid); commit(before, `Paste Design ${how}`); }
  const t = designNote(took, ids.length); note(t); sayProps(t);
}

// Align Group, as on the oracle (traces T0018, T0019): blocks line up on the group's
// bounding box; centers round to the nearest line.
function zSwap(sid, b, up) {
  // The toolbar's one step: just past the next block it overlaps on that side, over any that it doesn't,
  // and the section is numbered again. With a pin every block counts (CAP-U4ZPRESS.json, CAP-U4ZSTACK.json,
  // CAP-U4ZPIN.json). The right-click Arrange goes past all it overlaps.
  const s = S(sid), all = [...s.blocks].sort((x, y) => lay(x).z - lay(y).z), mine = all.indexOf(b);
  const pinned = s.blocks.some((o) => o.layout[bp]?.sticky);
  const side = up ? all.slice(mine + 1) : all.slice(0, mine).reverse();
  const hit = side.find((o) => pinned || overlaps(lay(o).area, lay(b).area));
  if (!hit) return;
  const order = all.filter((x) => x !== b);
  order.splice(order.indexOf(hit) + (up ? 1 : 0), 0, b);
  order.forEach((x, n) => { lay(x).z = n + 1; });
}

// Phone Move Up and Move Down (traces T0020, T0021): the phone toolbar has these instead of
// Move Forward, Move Backward and Duplicate. The block trades places with the previous or
// next block in the phone stack (by start row): the lower one takes the upper one's start
// row, the upper one follows it. Heights, columns and z-index stay.
// A block hidden on the phone has no place in its order: Move Up and Down pass over it (phone-numbers.js counts the same).
function phoneStack(sid) {
  return S(sid).blocks.filter((o) => o.layout.mobile && !o.layout.mobile.hidden).sort((x, y) => x.layout.mobile.area[0] - y.layout.mobile.area[0] || x.layout.mobile.area[1] - y.layout.mobile.area[1]);
}
// A lock on either block holds the swap (block-lock.js), with the note; it returns false then.
function moveInStack(sid, b, up) {
  const stack = phoneStack(sid);
  const k = stack.indexOf(b);
  const other = stack[up ? k - 1 : k + 1];
  if (!other) return true;
  if (phoneMoveHeld(b, other)) { note(sayLocked()); return false; }
  const [upper, lower] = up ? [other, b] : [b, other];
  const U = upper.layout.mobile.area, Lw = lower.layout.mobile.area;
  const gap = Lw[0] - U[2];
  const uh = U[2] - U[0], lh = Lw[2] - Lw[0];
  lower.layout.mobile.area = [U[0], Lw[1], U[0] + lh, Lw[3]];
  upper.layout.mobile.area = [U[0] + lh + gap, U[1], U[0] + lh + gap + uh, U[3]];
  return true;
}

function alignGroup(kind) {
  const ids = [sel.bid, ...(sel.more || [])];
  const L = ids.map((id) => lay(B(sel.sid, id)));
  const r0 = Math.min(...L.map((l) => l.area[0])), r1 = Math.max(...L.map((l) => l.area[2]));
  const c0 = Math.min(...L.map((l) => l.area[1])), c1 = Math.max(...L.map((l) => l.area[3]));
  for (const l of L) {
    const [a0, b0, a1, b1] = l.area;
    const h = a1 - a0, w = b1 - b0;
    let r = a0, c = b0;
    if (kind === 'left') c = c0;
    if (kind === 'right') c = c1 - w;
    if (kind === 'hcenter') c = Math.round((c0 + c1) / 2 - w / 2);
    if (kind === 'top') r = r0;
    if (kind === 'bottom') r = r1 - h;
    if (kind === 'vcenter') r = Math.round((r0 + r1) / 2 - h / 2);
    l.area = [r, c, r + h, c + w];
  }
}

// Distribute Horizontally and Vertically (group-distribute.js): moves only, rows grow when needed; when it can't, the note says why.
function distributeGroup(axis) {
  const L = [sel.bid, ...(sel.more || [])].map((id) => lay(B(sel.sid, id)));
  const r = distributeAreas(L.map((l) => l.area), axis);
  if (!r.areas) { fail(`Distribute ${axis === 'v' ? 'Vertically' : 'Horizontally'}: ${r.why}`); updateUi(); return; }
  L.forEach((l, k) => { l.area = r.areas[k]; });
  growRows(S(sel.sid));
}

// Swap Places (group-swap.js): two blocks trade top lefts in this view's layout, sizes kept, pulled back from the right
// side; rows grow when the taller one lands lower.
function swapGroup() {
  const ids = [sel.bid, ...(sel.more || [])];
  if (ids.length !== 2) return;
  const [p, q] = ids.map((id) => lay(B(sel.sid, id)));
  [p.area, q.area] = swapAreas(p.area, q.area, COLS[bp] + 2);
  growRows(S(sel.sid));
}

// Center in Section (section-center.js): the block, or the group's box, moves so its middle sits on the canvas's middle line.
function centerInSection(sid, ids) {
  const L = ids.map((id) => lay(B(sid, id)));
  centerAreas(L.map((l) => l.area), LAST_LINE[bp]).forEach((a, k) => { L[k].area = a; });
}

// Match Width and Match Height (group-distribute.js): the first-picked block's columns or rows for all, start edges kept;
// a Text or Quote never goes under the rows its content needs, and the note names the ones that kept their own.
function matchGroup(k) {
  const v = k === 'h', bs = [sel.bid, ...(sel.more || [])].map((id) => B(sel.sid, id)), L = bs.map(lay);
  const m = v ? measure(feEl(sel.sid)) : null;
  const floors = bs.map((b) => (v && (b.type === 'text' || b.standin === 'quote') ? contentRows(b, m) : null));
  const r = matchAreas(L.map((l) => l.area), 0, v ? 'v' : 'h', floors, v ? Infinity : COLS[bp] + 2);
  L.forEach((l, n) => { l.area = r.areas[n]; });
  if (r.kept.length) note(`Match Height: ${r.kept.length > 1 ? `${r.kept.length} blocks keep their own rows, their text needs them` : 'one block keeps its own rows, its text needs them'}`);
  growRows(S(sel.sid));
}

// A child's handles (S3.json children): a drag fixes W, H or both, one undo step.
function startKidResize(e, dir) {
  const { sid, bid } = sel, b = B(sid, bid), el = blockEl(bid);
  const q = el.getBoundingClientRect(), before = JSON.stringify(model);
  const x0 = e.clientX, y0 = e.clientY, axisW = /[ew]/.test(dir), axisH = /[ns]/.test(dir);
  const size = (ev) => ({ w: Math.max(20, q.width + (dir.includes('w') ? x0 - ev.clientX : ev.clientX - x0)), h: Math.max(20, q.height + (dir.includes('n') ? y0 - ev.clientY : ev.clientY - y0)) });
  const apply = (ev) => {
    const z = size(ev);
    const m = bp === 'mobile' ? 'm' : '';
    if (axisW) { el.dataset[`${m}w`] = 'fixed'; el.style.setProperty(`--kid-${m}w`, `${z.w}px`); }
    if (axisH) { el.dataset[`${m}h`] = 'fixed'; el.style.setProperty(`--kid-${m}h`, `${z.h}px`); }
  };
  const on = [[win, 'pointermove', apply], [win, 'pointerup', up], [win, 'pointercancel', up], [win, 'keydown', up], [window, 'keydown', up]];
  function up(ev) { // a cancelled touch or Escape puts the size back with no undo step
    if (ev.type === 'keydown' && ev.key !== 'Escape') return;
    for (const [o, t, f] of on) o.removeEventListener(t, f, true);
    if (ev.type !== 'pointerup') {
      if (ev.type === 'keydown') { ev.preventDefault(); ev.stopImmediatePropagation(); }
      return renderSectionDom(sid);
    }
    const z = size(ev);
    if (ev.clientX === x0 && ev.clientY === y0) return;
    b[kidSizeKey(bp)] = { ...b[kidSizeKey(bp)], ...(axisW ? { w: `${Math.round(z.w)}px` } : {}), ...(axisH ? { h: `${Math.round(z.h)}px` } : {}) };
    renderSectionDom(sid);
    commit(before, `Resized ${bid} in its stack`);
  }
  try { doc.documentElement.setPointerCapture(e.pointerId); } catch {} // a let-go over the panel or top bar still ends it
  for (const [o, t, f] of on) o.addEventListener(t, f, true);
}

// A child picked from Layers, dragged on desktop (stack-drag.js): over its stack a line shows its new place; off the stack, over
// the grid, a ring shows the cell where it lands as a block of its own, the stack closing up, and a stack left with one child
// unstacks. One undo step, the child selected; Escape or a cancelled pointer puts it back with no step.
const rectOf = (id) => blockEl(id)?.getBoundingClientRect() || null;
function startKidDrag(e) {
  const { sid, bid } = sel, s = S(sid), st = parentStack(sid, bid), kid = B(sid, bid), fe = feEl(sid), before = JSON.stringify(model);
  const x0 = e.clientX, y0 = e.clientY;
  const own = (name) => { kid.layout ||= {}; kid.layout[name] ||= { z: 1, justify: 'flex-start', align: 'flex-start' }; kid.layout[name].area ||= [1, 2, 3, 10]; return kid.layout[name]; };
  let armed = false, spot = null;
  const move = (ev) => {
    if (!armed && Math.hypot(ev.clientX - x0, ev.clientY - y0) <= 10) return;
    armed = true;
    const el = blockEl(bid); if (el) el.style.opacity = '0.5';
    const into = heldStack(doc, [st], bid, ev.clientX, ev.clientY, rectOf), m = measure(fe), r = m.r;
    const onGrid = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
    spot = into ? { at: into.at } : { cell: onGrid ? dropCell(m, ev.clientX, ev.clientY) : null };
    if (into) return;
    if (!spot.cell) { clearSlot(doc); return; }
    const a = placeArea(spot.cell, own('desktop').area, LAST_LINE.desktop, Infinity);
    showSlot(doc, { left: m.colStart[a[1] - 1], top: r.top + (a[0] - 1) * m.pitch, width: m.colEnd[a[3] - 2] - m.colStart[a[1] - 1], height: (a[2] - a[0]) * m.pitch - m.rg }, true);
  };
  const on = [[win, 'pointermove', move], [win, 'pointerup', up], [win, 'pointercancel', up], [win, 'keydown', up], [window, 'keydown', up]];
  function up(ev) {
    if (ev.type === 'keydown' && ev.key !== 'Escape') return;
    for (const [o, t, f] of on) o.removeEventListener(t, f, true);
    try { doc.documentElement.releasePointerCapture(e.pointerId); } catch {}
    if (ev.type === 'keydown') { ev.preventDefault(); ev.stopImmediatePropagation(); }
    if (armed && ev.type === 'pointerup') move(ev);
    clearSlot(doc);
    if (!armed) return;
    if (ev.type !== 'pointerup' || !spot || (spot.at == null && !spot.cell)) { model = JSON.parse(before); return renderSectionDom(sid); }
    const rest = st.children.filter((c) => c !== kid);
    if (spot.at != null) { rest.splice(spot.at, 0, kid); st.children = rest; }
    else {
      st.children = rest;
      fitStack(st, kid, -1);
      for (const name of ['desktop', 'mobile']) own(name).z = Math.max(0, ...s.blocks.map((o) => o.layout[name].z)) + 1;
      kid.layout.desktop.area = placeArea(spot.cell, kid.layout.desktop.area, LAST_LINE.desktop, Infinity);
      const p = kid.layout.mobile.area, top = Math.max(1, ...s.blocks.map((o) => o.layout.mobile.area[2]));
      kid.layout.mobile.area = [top, p[1], top + p[2] - p[0], p[3]];
      s.blocks.splice(s.blocks.indexOf(st) + 1, 0, kid);
      if (st.children.length === 1) unstack(sid, st);
      else if (!st.children.length) s.blocks = s.blocks.filter((o) => o !== st);
      for (const name of ['desktop', 'mobile']) s.rows[name] = Math.max(s.rows[name], ...s.blocks.map((o) => o.layout[name].area[2] - 1));
    }
    renderSectionDom(sid);
    select({ sid, bid });
    commit(before, spot.at != null ? `Moved ${bid} in its stack` : `Moved ${bid} out of its stack`);
  }
  try { doc.documentElement.setPointerCapture(e.pointerId); } catch {}
  for (const [o, t, f] of on) o.addEventListener(t, f, true);
}

// Stack Blocks (S3, parity/findings/S3.json). A row when the blocks' centres spread wider than
// tall, else a column. From the top-left of the group the stack spans, in a row, the sum of the
// children's columns and the tallest; in a column the widest and the sum of their rows. Phones are
// always a column. It takes the group's top z, and the blocks keep their layouts for Unstack.
const spanOf = (a) => [a[2] - a[0], a[3] - a[1]];
function stackBlocks() {
  normalize(sel.sid); // the oracle works on normalized rows here too
  const s = S(sel.sid);
  const ids = [sel.bid, ...(sel.more || [])];
  const parts = ids.map((id) => B(sel.sid, id));
  const boxes = parts.map((b) => blockEl(b.id).getBoundingClientRect());
  const spread = (k) => { const c = boxes.map((q) => q[k] + (k === 'left' ? q.width : q.height) / 2); return Math.max(...c) - Math.min(...c); };
  const direction = spread('left') > spread('top') ? 'row' : 'column';
  const areaOf = (name, dir) => {
    const A = parts.map((b) => b.layout[name].area), S2 = A.map(spanOf);
    const r = Math.min(...A.map((a) => a[0])), c = Math.min(...A.map((a) => a[1]));
    const h = S2.map((x) => x[0]), w = S2.map((x) => x[1]), sum = (v) => v.reduce((m, x) => m + x, 0);
    return [r, c, r + (dir === 'row' ? Math.max(...h) : sum(h)), Math.min(c + (dir === 'row' ? sum(w) : Math.max(...w)), COLS[name] + 2)];
  };
  const key = direction === 'row' ? [1, 0] : [0, 1];
  const order = [...parts].sort((p, q) => { const a = p.layout.desktop.area, c = q.layout.desktop.area; return a[key[0]] - c[key[0]] || a[key[1]] - c[key[1]]; });
  const id = `stack-${Date.now().toString(36)}`;
  const layout = {};
  for (const name of ['desktop', 'mobile']) layout[name] = { area: areaOf(name, name === 'desktop' ? direction : 'column'), z: Math.max(...parts.map((b) => b.layout[name].z)), justify: 'flex-start', align: 'flex-start' };
  const stack = { id, type: 'stack', direction, gap: 20, children: order.map((c) => (c.type === 'button' ? { ...c, fit: true } : c)), layout };
  const at = Math.min(...parts.map((b) => s.blocks.indexOf(b)));
  s.blocks = s.blocks.filter((b) => !ids.includes(b.id));
  s.blocks.splice(at, 0, stack);
  for (const name of ['desktop', 'mobile']) s.rows[name] = Math.max(s.rows[name], layout[name].area[2] - 1);
  sel = { sid: sel.sid, bid: id };
}
// Unstack (S3.json unstack): the first child takes the stack's corner, each next one follows with
// its own spans: below in a column, one column clear to the right in a row. New z values on top;
// the last child ends up selected. Phones are a column.
function unstack(sid, b) {
  const s = S(sid);
  for (const name of ['desktop', 'mobile']) {
    let [r, c] = b.layout[name].area;
    let z = Math.max(...s.blocks.map((o) => o.layout[name].z));
    const row = name === 'desktop' && stackAxes(b, 'desktop').direction === 'row';
    for (const kid of b.children) {
      const L = kid.layout[name], [h, w] = spanOf(L.area);
      const left = Math.min(c, COLS[name] + 2 - w);
      L.area = [r, left, r + h, left + w];
      L.z = ++z;
      if (row) c = left + w + 1; else r += h;
    }
  }
  const at = s.blocks.indexOf(b);
  s.blocks.splice(at, 1, ...b.children);
  for (const name of ['desktop', 'mobile']) s.rows[name] = Math.max(s.rows[name], ...s.blocks.map((o) => o.layout[name].area[2] - 1));
  sel = { sid, bid: b.children[b.children.length - 1].id };
}

// Layers, as on the oracle: the section's blocks front to back by z-index; text blocks
// show their first words, others their type. Click selects, drag reorders.
// Edit Section (P3, P4, P5, S1, S2), the oracle's three tabs (parity/findings/PANEL.json,
// SETTINGS.json): Design has Row Count, Gap (Zero 0px, Medium 11px, Custom column and row
// gaps 0 to 50px), Fill Screen, Height S/M/L/Custom and vertical Alignment; Background has
// Background Width; Colors has ten themes. Divider adds the default wave with Shape, Stroke, Color and Thickness (parity/findings/CAP-DIVSHAPES.json). Unchecking Fill Screen makes the section fit its
// content and hides Height and Alignment, as on the oracle.
const THEMES = [['Lightest 1', 'white'], ['Lightest 2', 'white-bold'], ['Light 1', 'light'], ['Light 2', 'light-bold'], ['Bright 1', 'bright-inverse'],
  ['Bright 2', 'bright'], ['Dark 1', 'dark'], ['Dark 2', 'dark-bold'], ['Darkest 1', 'black'], ['Darkest 2', 'black-bold']];
const MEDIUM_GAP = 11;
let sectionTab = 'Design';
let customGap = false;
let secView = null; // 'shape' or 'art': the panel behind Edit Settings
let secMore = {}; // which size rows show their slider
let filterOpen = false, tipOpen = false;
let copiedStyle = null; // Copy Style's look, for this editor session
// The Design tab's Shuffle walks the seven shapes in one order, kept for the session, and never picks No Shape.
let shapeDeck = null, shapeAt = 0;
const nextShape = (cur) => {
  if (!shapeDeck) { shapeDeck = ['rounded', 'soft', 'slanted', 'scalloped', 'wavy', 'jagged', 'pointed'].sort(() => Math.random() - 0.5); shapeAt = Math.floor(Math.random() * 7); }
  do shapeAt = (shapeAt + 1) % 7; while (shapeDeck[shapeAt] === cur);
  return shapeDeck[shapeAt];
};
const fillScreen = (s) => !(s.height === 'custom' && s.customHeight == null);
const gapKind = (s) => (customGap ? 'custom' : s.gap === 0 && (s.rowGap ?? 0) === 0 ? 'zero' : s.gap === MEDIUM_GAP && (s.rowGap ?? MEDIUM_GAP) === MEDIUM_GAP ? 'medium' : 'custom');
function onSectionClick(e) {
  const btn = e.target.closest('button[data-sact]');
  if (!btn || !secSid()) return;
  e.stopImmediatePropagation();
  const s = S(secSid());
  const { sact: act, v } = btn.dataset;
  // A press keeps the focus on the tab it opened, through the redraw, as the block panel's (CAP-T12SECTABS.json).
  if (act === 'tab') { const had = sectionPanel.contains(btn); sectionTab = v; customGap = false; secView = null; secMore = {}; filterOpen = tipOpen = false; renderPanel(); if (editSid) renderSectionPanel(); if (had) sectionPanel.querySelector(`[data-sact="tab"][data-v="${v}"]`)?.focus(); return; }
  const redraw = () => { renderPanel(); if (editSid) renderSectionPanel(); };
  if (act === 'view') { secView = v || null; secMore = {}; const n = sectionPanel; n.scrollTop = 0; redraw(); n.scrollTop = 0; return; }
  if (act === 'filterOpen') { filterOpen = !filterOpen; redraw(); return; }
  // Art's rows (parity/findings/CAP-ARTROWS.json): folds and tabs are not page changes, each value is one undo step.
  if (act === 'artFold') { const k = `artFold:${v}`; secMore = { ...secMore, [k]: !secMore[k] }; redraw(); return; }
  if (act === 'artTab') { secMore = { ...secMore, artCustom: v === 'custom' }; redraw(); return; }
  if (act === 'artFilterOpen') { secMore = { ...secMore, artFilterOpen: !secMore.artFilterOpen }; redraw(); return; }
  if (act === 'artAddImage') { sectionPanel.querySelector('[data-art-image]').click(); return; }
  if (act === 'storageTip') { tipOpen = !tipOpen; redraw(); return; }
  if (v === 'more' && act !== 'artSeg') { secMore = { ...secMore, [act]: !secMore[act] }; redraw(); return; }
  // A row's more button shows its sliders and takes no undo step, as read (CAP-ARTSHUFFLE.json).
  if (act === 'artSeg' && v === 'more') { if (s.bgArt) s.bgArt = { ...s.bgArt, set: artSeg(s.bgArt.name, s.bgArt.set || {}, btn.dataset.k, v) }; redraw(); return; }
  // Copy Style keeps the section's look for the session and takes no step; Paste Style is one step (section-style-copy.js).
  if (act === 'copyStyle') { copiedStyle = copySectionStyle(s); redraw(); sectionPanel.querySelector('[data-sact="copyStyle"]')?.focus(); return; }
  if (act === 'gap' && v === 'custom') { customGap = true; renderPanel(); if (editSid) renderSectionPanel(); return; }
  segShown = null;
  const before = JSON.stringify(model);
  if (act === 'gap') { customGap = false; s.gap = v === 'zero' ? 0 : MEDIUM_GAP; s.rowGap = s.gap; }
  // Custom height after a flattening Vertical press starts again at 1 (difference 104, CAP-P3ALIGN2.json, CAP-P3ALIGN4.json).
  // S, M or L keeps the flat mark: top and bottom then keep no padding (CAP-P3VERT-VB, CAP-P3ALIGN3, read twice); Custom ends it.
  if (act === 'height') { s.customHeight = v === 'custom' ? (s.flat ? 1 : s.customHeight ?? 1) : undefined; s.height = v; if (v === 'custom') delete s.flat; panelFlat = null; }
  // A Vertical press on a Custom height section drops its min-height and padding to 0 until the next Custom or field change
  // (difference 102; CAP-P3ALIGN2 to 4, frozen rule 12 of 12). Only when the size was set in the panel.
  // A top or bottom press on S, M or L that isn't flat leaves a 4vw gutter on Custom's near edge from then on (CAP-P3VERT-VA, VC, read twice).
  if (act === 'valign') { if (v !== s.valign && s.height === 'custom' && s.customHeight != null) s.flat = true; if (v !== 'middle' && s.height !== 'custom' && !s.flat) s.gutter = true; s.valign = v; }
  if (act === 'bgWidth') s.bgWidth = v;
  // Restack from Desktop: one step, and the section's own phone places stand, so the commit doesn't take it as a hand move.
  if (act === 'restack') { if (bp === 'mobile') letPhoneFollow(s.id); return; }
  // With sections picked together, every picked one takes it in the same step (section-multi.js).
  if (act === 'pasteStyle' && copiedStyle) { for (const x of sectionMulti?.pasteTargets(s) || [s]) { pasteSectionStyle(x, copiedStyle); if (x !== s) renderSectionDom(x.id); } customGap = false; panelFlat = null; heightShown = null; }
  if (act === 'theme') s.theme = v;
  if (act === 'dividerStroke') { if (v === 'solid') delete s.dividerStroke; else s.dividerStroke = v; }
  if (act === 'dividerThickness') { secMore = { ...secMore, dividerThickness: false }; if (v === 'M') delete s.dividerThickness; else s.dividerThickness = v; }
  if (act === 'dividerShape') { if (v === 'wavy') delete s.dividerShape; else s.dividerShape = v; }
  if (act === 'dividerWidth') { secMore = { ...secMore, dividerWidth: false }; s.dividerWidth = DIVIDER_WIDTHS[v]; if (s.dividerWidth === 100) delete s.dividerWidth; }
  if (act === 'dividerHeight') { secMore = { ...secMore, dividerHeight: false }; s.dividerHeight = DIVIDER_HEIGHTS[v]; if (s.dividerHeight === 6) delete s.dividerHeight; }
  if (act === 'dividerFlip' || act === 'dividerFlipY') { if (s[act]) delete s[act]; else s[act] = true; }
  // Shuffle Settings picks another pair from the S, M, L sizes and the flips. On the Design tab it also goes to the next shape (CAP-DIVSHAPES.json, shuffle).
  if (act === 'shapeShuffle') { const next = nextShape(s.dividerShape || 'wavy'); if (next === 'wavy') delete s.dividerShape; else s.dividerShape = next; }
  if (act === 'shuffle' || act === 'shapeShuffle') {
    const now = `${s.dividerWidth ?? 100}/${s.dividerHeight ?? 6}`, W = Object.values(DIVIDER_WIDTHS), H = Object.values(DIVIDER_HEIGHTS);
    let w, h;
    do { w = W[Math.floor(Math.random() * 3)]; h = H[Math.floor(Math.random() * 3)]; } while (`${w}/${h}` === now);
    s.dividerWidth = w; s.dividerHeight = h;
    if (w === 100) delete s.dividerWidth;
    if (h === 6) delete s.dividerHeight;
    for (const flip of ['dividerFlip', 'dividerFlipY']) { if (Math.random() < 0.5) s[flip] = true; else delete s[flip]; }
  }
  if (act === 'bgKind') { filterOpen = tipOpen = false; if (v === 'Image') delete s.bgKind; else s.bgKind = v; if (v === 'Gradient' && !s.bgGradient) s.bgGradient = newSectionGradient(); if (JSON.stringify(model) === before) { redraw(); return; } }
  if (act === 'art') {
    if (v === 'none') delete s.bgArt; else if (s.bgArt?.name !== v) s.bgArt = { name: v, colors: artDefaults(v) };
  }
  if (act === 'artShuffle' && s.bgArt) s.bgArt = { ...s.bgArt, set: artShuffled(s.bgArt.name, s.bgArt.set || {}) };
  if (act === 'artSeg' && s.bgArt) s.bgArt = { ...s.bgArt, set: artSeg(s.bgArt.name, s.bgArt.set || {}, btn.dataset.k, v) };
  if (act === 'artPreset' && s.bgArt) s.bgArt = { ...s.bgArt, set: { ...s.bgArt.set, preset: v } };
  if (act === 'artFilter' && s.bgArt) { secMore = { ...secMore, artFilterOpen: false }; s.bgArt = { ...s.bgArt, set: { ...s.bgArt.set, filter: v } }; if (JSON.stringify(model) === before) { redraw(); return; } }
  if (act === 'artInvert' && s.bgArt) s.bgArt = { ...s.bgArt, colors: [...s.bgArt.colors].reverse() };
  if (act === 'bgFilter') { filterOpen = false; if (v === 'None') { delete s.bgFilter; delete s.bgFilterStrength; } else s.bgFilter = v; if (JSON.stringify(model) === before) { redraw(); return; } }
  if (act === 'bgSpeed') { const n = Math.min(2, Math.max(0.5, (s.bgSpeed ?? 1) + Number(v))); if (n === 1) delete s.bgSpeed; else s.bgSpeed = n; }
  if (JSON.stringify(model) === before) { redraw(); return; }
  renderSectionDom(s.id);
  commit(before, `Section ${s.id} ${act} set to ${v}`);
}

panel.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn || !sel) return;
  if (blocksStack(btn.dataset.act) && anyLocked(selBlocks())) { note(sayLocked()); return; }
  const before = JSON.stringify(model);
  const b = B(sel.sid, sel.bid);
  const L = lay(b);
  if (btn.dataset.act === 'z+' || btn.dataset.act === 'z-') zSwap(sel.sid, b, btn.dataset.act === 'z+');
  if ((btn.dataset.act === 'up' || btn.dataset.act === 'down') && !moveInStack(sel.sid, b, btn.dataset.act === 'up')) return;
  if (btn.dataset.act === 'justify') L.justify = btn.dataset.v;
  if (btn.dataset.act === 'align') alignGroup(btn.dataset.v);
  if (btn.dataset.act === 'stack') stackBlocks();
  if (btn.dataset.act === 'add') return addPicked(btn.dataset.v, sel.sid);
  renderSectionDom(sel.sid);
  frameToLanded(sel.bid);
  commit(before, `${btn.textContent} on ${b.id}`);
});

// The custom height reads a whole number each time its slider or field changes, and the section follows at
// once (parity/findings/CAP-P3FIELD.json). The field's undo step comes on Enter; the slider's on each move
// while held (difference 100, CAP-P3UNDO2.json). No number shows NaN with the slider at its middle, and the
// height stays. The slider stops at 1 to 100, the field keeps what it read.
let heightBefore = null;
// The first digits of a replacement can briefly make the page too short for
// its scroll position. Restore it as the number grows (CAP-P3PANELTOP2, 130).
let heightEdit = null;
// After NaN, the panel opened again shows an empty field with the slider at its middle (difference 101,
// CAP-P3UNDO.json, one reading): by section, the height that NaN kept.
const heightNaN = new Map();
// A flat section's panel, opened again, shows S checked and no slider; the open panel keeps Custom (104, CAP-P3ALIGN2 to 4).
let panelFlat = null;
// The Height and Alignment buttons the open panel showed before an Undo (99): [sid, { height, valign }].
let segShown = null;
// What the open panel shows instead of the model, until its field or slider changes or it opens again: [sid, slider, field].
let heightShown = null;
function showHeight(n) {
  const [range, field] = sectionPanel.querySelectorAll('.sp-custom-height input');
  if (field.value !== String(n)) field.value = String(n);
  range.value = String(n);
}
function followHeight(input) {
  const s = S(secSid()), n = parseInt(input.value, 10);
  showHeight(n);
  heightShown = segShown = null;
  if (Number.isNaN(n)) heightNaN.set(s.id, s.customHeight); else heightNaN.delete(s.id);
  if (Number.isNaN(n) || n === s.customHeight) return;
  const before = JSON.stringify(model);
  const typed = input.type === 'text' && editSid === s.id && bp === 'desktop';
  // A single fill changes the band once. A replacement typed by keys
  // can collapse it between digits. Keep the initial geometry for both.
  const first = heightEdit === null;
  if (typed && first) {
    const el = sectionEl(s.id), q = el.getBoundingClientRect();
    const wrapper = el.querySelector(':scope > .content-wrapper')?.getBoundingClientRect();
    heightEdit = {
      scrollY: win.scrollY, top: panelPlace?.top,
      compact: q.height > s.customHeight * win.innerHeight / 100 + 1,
      overflows: wrapper?.bottom > win.innerHeight,
      spans: panelPlace?.edited && q.top <= 0 && q.bottom >= win.innerHeight,
    };
  }
  s.customHeight = n;
  delete s.flat;
  renderSectionDom(s.id);
  if (input.type !== 'range') {
    heightBefore ??= before;
    if (typed) {
      if (win.scrollY !== heightEdit.scrollY) win.scrollTo({ top: heightEdit.scrollY, behavior: 'instant' });
      // Every digit moves the panel. A ResizeObserver alone can miss the
      // short intermediate heights of a fast replacement (CAP-P3SPLIT-1).
      placeChrome(false, { ...heightEdit, first });
    }
    return;
  }
  // A step of its own, with no redraw of the panel under the held slider: it redraws on let go.
  pushStep(undoStack, before, `Section ${s.id} customHeight set to ${n}`);
  redoStack.length = 0; keepSteps();
  note(`Section ${s.id} customHeight set to ${n}`);
  $('undo').disabled = false;
  nameSteps($('undo'), $('redo'), undoStack, redoStack);
}
function settleHeight(shown) {
  const before = heightBefore, sid = secSid();
  heightBefore = heightEdit = null;
  if (before && before !== JSON.stringify(model)) commit(before, `Section ${sid} customHeight set to ${shown}`);
  if (Number.isNaN(parseInt(shown, 10)) && sectionPanel.querySelector('.sp-custom-height')) showHeight(NaN);
}

// A typed box (text or number) keeps the focus through the panel's redraw, or a Tab goes on to the next control, and says
// in words when its value was refused or held to its range (ours, scout 9's slice 8).
function onSectionChange(e) {
  const input = e.target.closest('input[data-act]');
  if (!input || !secSid()) return;
  if (input.type !== 'text' && input.type !== 'number') { sectionChange(input); return; }
  const q = `input[data-act="${input.dataset.act}"][type="${input.type}"]`;
  let say = '';
  keepFocus(input, sectionPanel, q, () => { say = sectionChange(input) || ''; });
  if (say) sayUnder(sectionPanel.querySelector(q), say);
}
function sectionChange(input) {
  const before = JSON.stringify(model);
  let said = ''; // the words under a typed box (Row Count)
  const s = S(secSid());
  const act = input.dataset.act;
  if (act === 'artRange' || act === 'artCheck') {
    if (!s.bgArt) return;
    const v = act === 'artCheck' ? input.checked : clampArt(input);
    if (v === null) { renderPanel(); if (editSid) renderSectionPanel(); return; } // a typed non-number: the stored value comes back, no step
    s.bgArt = { ...s.bgArt, set: { ...s.bgArt.set, [input.dataset.k]: v } };
    if (JSON.stringify(model) === before) return;
    commit(before, `Art ${input.getAttribute('aria-label')} changed`);
    renderPanel(); if (editSid) renderSectionPanel();
    return;
  }
  if (act === 'anchor') {
    const v = input.value.trim().replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
    if (anchorClash(model.sections, s.id, v, input)) { /* kept: the box shows the old name */ } else if (v) s.anchor = v; else delete s.anchor;
  } else if (act === 'divider') {
    if (input.checked) s.divider = true; else { delete s.divider; for (const k of ['dividerStroke', 'dividerThickness', 'dividerShape', 'dividerWidth', 'dividerHeight', 'dividerFlip', 'dividerFlipY', 'dividerAlign', 'dividerColor']) delete s[k]; }
  } else if (act === 'hidden') {
    if (input.checked) s.hidden = true; else delete s.hidden;
  } else if (isViewHideAct(act)) {
    if (input.checked) s[act] = true; else delete s[act];
  } else if (act === 'fill') {
    if (input.checked) { s.height = 'medium'; delete s.customHeight; } else { s.height = 'custom'; delete s.customHeight; }
    delete s.flat;
  } else if (act === 'customHeight') {
    followHeight(input);
    // CAP-P3EDGE: on committing a height, the wrapper's top in frame
    // coordinates passes the outer window height. Reopening scrolls it back.
    const wrapperTop = heightEdit === null ? undefined
      : sectionEl(s.id)?.querySelector(':scope > .content-wrapper')?.getBoundingClientRect().top;
    if (Number.isFinite(wrapperTop) && wrapperTop > window.innerHeight) {
      hoverSid = s.id;
      closeSectionPanel(input.value);
      chrome.querySelector('[data-sc="edit"]')?.focus({ preventScroll: true });
      return;
    }
    settleHeight(input.value);
    if (input.type === 'range') updateUi(); // the slider's let go: its steps are in, the panel and Save follow
    return;
  } else {
    const comma = input.type === 'number' && !!input.dataset.comma; // see the beforeinput below
    delete input.dataset.comma;
    const v = comma ? NaN : Math.round(input.type === 'text' ? typedNumber(input.value) : input.value === '' ? NaN : Number(input.value)); // '': a number box's bad input
    const rowsWas = s.rows[bp], least = Number(input.min);
    if (!Number.isFinite(v)) { showActValue(input, s); return act !== 'rows' ? '' : comma ? `Row Count takes a whole number, with no comma; it stays ${rowsWas}.` : `Row Count takes a whole number from ${least} to 10000; it stays ${rowsWas}.`; }
    if (act === 'dividerWidth') { s.dividerWidth = Math.min(150, Math.max(1, v)); if (s.dividerWidth === 100) delete s.dividerWidth; }
    if (act === 'dividerHeight') { s.dividerHeight = Math.min(150, Math.max(1, v)); if (s.dividerHeight === 6) delete s.dividerHeight; }
    if (act === 'dividerThickness') s.dividerThickness = Math.min(50, Math.max(1, v));
    if (act === 'dividerAlign') { s.dividerAlign = Math.min(1000, Math.max(-1000, v)); if (!s.dividerAlign) delete s.dividerAlign; }
    if (act === 'bgFilterStrength') s.bgFilterStrength = Math.min(100, Math.max(0, v));
    if (act === 'bgOverlayOpacity') writeOverlayOpacity(s, v);
    if (act === 'rows') {
      s.rows[bp] = Math.min(10000, Math.max(least, v));
      if (v !== s.rows[bp]) said = `Row Count is ${v > 10000 ? 'at most' : 'at least'} ${s.rows[bp]}; ${s.rows[bp] === rowsWas ? 'it stays' : 'set to'} ${s.rows[bp]}.`;
    }
    if (act === 'gap' && Math.min(50, Math.max(0, v)) !== s.gap) { s.rowGap = s.rowGap ?? s.gap; s.gap = Math.min(50, Math.max(0, v)); }
    if (act === 'rowGap' && Math.min(50, Math.max(0, v)) !== (s.rowGap ?? s.gap)) s.rowGap = Math.min(50, Math.max(0, v));
  }
  if (JSON.stringify(model) === before) { showActValue(input, s); return said; } // refused or no change: the box shows the section's value
  renderSectionDom(s.id);
  commit(before, `Section ${s.id} ${act} set to ${input.type === 'checkbox' ? input.checked : input.value}`);
  return said;
}

// ---------- section chrome (U9, U10) ----------
// Hovering a section shows its toolbar; Edit Section opens the settings in a floating panel
// for that section, with or without a selected block.
const chrome = $('section-chrome');
// A wheel turn over the section's own buttons scrolls the page, and the chrome stays on its section (CAP-U9REST.json).
chrome.addEventListener('wheel', (e) => { e.preventDefault(); frame.contentWindow.scrollBy({ top: e.deltaY, left: e.deltaX }); }, { passive: false });
const sectionPanel = $('section-panel');
const addMenu = $('add-block-menu');
let hoverSid = null;
// Alt+Shift+E shows a selected block's section chrome, card too, for the keys (chrome-keys.js).
// Opened with none selected, Escape focuses the section's first block shown in this view, else the canvas.
let chromeFrom = null; // the block reached by Tab that Alt+Shift+E was pressed on, with nothing selected
// The key's target when it is a block of an edited section, focused and not in the selection: one reached by Tab (J14).
function tabbedBlock(e) {
  const t = e.target;
  if (!t?.matches?.('.fluid-engine > .fe-block') || (sel && [sel.bid, ...(sel.more || [])].includes(t.dataset.blockId))) return null;
  const sid = t.closest('section[data-section-id]')?.dataset.sectionId;
  return sid && S(sid) && B(sid, t.dataset.blockId) && sectionEditable(model, sid) ? t : null;
}
const chromeKeys = sectionChromeKeys({ chrome, place: () => placeChrome(), block: (sid) => {
  if (sel) return blockEl(sel.bid);
  const from = chromeFrom && sectionEl(sid)?.querySelector(`.fe-block[data-block-id="${chromeFrom}"]`);
  if (from?.getClientRects().length) return from;
  const b = [...(sectionEl(sid)?.querySelectorAll('.fe-block') || [])].find((x) => x.getClientRects().length);
  if (!b) frame.focus({ preventScroll: true });
  return b || null;
} });
// Copy and Paste on a section's keyboard controls act on it even if Alt+Shift+E left a block selected.
const sectionClip = bindSectionClip({ chrome,
  sid: (key) => {
    const sid = chromeSid();
    return sid && !editing && !gesture && (!sel || (key !== 'x' && chromeKeys.sid() === sid)) ? S(sid) : null;
  },
  noClip: () => { fail('Copy a section before pasting.'); updateUi(); },
  ok: (sid) => !!(S(sid) && sectionEl(sid) && sectionEditable(model, sid) && !isFooterSection(model, sid) && !document.body.classList.contains('is-preview')),
  cut: (sid) => {
    if (S(sid).locked) { sayHeld(); return; } // a locked section is not removed (section-lock.js)
    const before = JSON.stringify(model), k = model.sections.findIndex((x) => x.id === sid);
    sectionsRemoved.keep(model.sections[k], sectionName(model.sections[k], blockWords)); // Add a Section's Removed list (section-trash.js)
    model.sections.splice(k, 1);
    if (editSid === sid) editSid = null;
    hoverSid = null; chromeKeys.forget();
    renderAll(); renderSectionPanel();
    commit(before, `Cut section ${sid}`);
    placeChrome(); frame.focus({ preventScroll: true });
    removedNote.show('Removed a section');
  },
  paste: (section, below) => {
    const before = JSON.stringify(model), k = model.sections.findIndex((x) => x.id === below);
    const keyed = !!chromeKeys.sid();
    const copy = copySectionIds(section, model.sections, newId);
    model.sections.splice(k + 1, 0, copy);
    if (keyed) sel = null;
    renderAll(); renderSectionPanel();
    commit(before, `Pasted section ${copy.id}`);
    hoverSid = copy.id;
    if (keyed) chromeKeys.open(copy.id, true); else placeChrome();
    if (keepSectionInView(sectionEl(copy.id), frame.contentWindow)) placeChrome();
  },
});
// The row handle from the keyboard (row-keys.js): the same rule as its drag below, need from the blocks.
const rowNeed = (s) => Math.max(1, ...s.blocks.map((b) => lay(b).area[2] - 1));
const rowKeys = rowHandleKeys({
  chrome,
  rows: () => { const s = S(chromeSid()); return s ? { sid: s.id, now: s.rows[bp], need: rowNeed(s) } : null; },
  set: (sid, n) => { S(sid).rows[bp] = n; renderSectionDom(sid); placeChrome(); },
  snap: () => JSON.stringify(model),
  commit,
});
let editSid = null;
const editSectionOpened = new Set();
let panelPlace = null;
let panelKeyed = false;
sectionPanel.addEventListener('keydown', () => { panelKeyed = true; }, true);
sectionPanel.addEventListener('pointerdown', () => { panelKeyed = false; }, true);
const secSid = () => editSid || sel?.sid || null;
panel.addEventListener('click', onSectionClick, true);
panel.addEventListener('change', onSectionChange);
sectionPanel.addEventListener('click', onSectionClick, true);
// Only Edit Section's open tab is a Tab stop (tabindex 0, the others -1), and arrow keys move between them (tab-keys.js).
tabArrows(sectionPanel, '[data-sact="tab"]');
choiceArrows(sectionPanel); // Background type, Gradient type and Pattern: one Tab stop each, moved by the arrows (stroke-keys.js)
watchSectionEscape(sectionPanel, () => editSid);
sectionPanel.addEventListener('change', onSectionChange);
// Retyping the original height fires input for each digit but no change on blur.
sectionPanel.addEventListener('focusout', (e) => {
  if (heightBefore !== null && e.target.matches('.sp-custom-height input[type="text"]')) settleHeight(e.target.value);
});
// A number box (Row Count) reads a typed comma by the browser's language, and its value can't say which: "1,5" is 15 in an
// English Chrome and 1.5 in a Norwegian one. So a comma typed since the box took the focus refuses the value, in words.
sectionPanel.addEventListener('beforeinput', (e) => { if (e.target.matches?.('input[type="number"][data-act]') && e.data?.includes(',')) e.target.dataset.comma = '1'; }, true);
sectionPanel.addEventListener('focusin', (e) => { if (e.target.dataset?.comma) delete e.target.dataset.comma; });
wireRowFit(sectionPanel);
// A row of the Design tab's Animations group (section-anims.js) closes Edit Section, picks its block and opens the block's
// Edit panel on the Animation tab, as a Layers row picks its block.
sectionPanel.addEventListener('click', (e) => {
  const row = e.target.closest('[data-sanim]'), sid = editSid, b = row && sid && B(sid, row.dataset.sanim);
  if (!b) return;
  closeSectionPanel(); select({ sid, bid: b.id }); openEdit(b); designTab = 'Animation'; updateUi();
  if (!blockPanel.hidden) blockPanel.focus({ preventScroll: true });
});
sectionPanel.addEventListener('change', async (e) => {
  const input = e.target.closest('input[data-art-image]');
  if (!input?.files[0] || !S(secSid())?.bgArt) return;
  const s = S(secSid()), before = JSON.stringify(model);
  if (input.files[0].size > 20 * 1024 * 1024) { fail('That picture is over 20 MB'); updateUi(); return; }
  const pic = await readPicture(input.files[0]).catch(() => null);
  if (!pic) { fail('That file is not a picture'); updateUi(); return; }
  s.bgArt = { ...s.bgArt, set: { ...s.bgArt.set, custom: pic.src } };
  commit(before, 'Art image set');
  renderPanel(); if (editSid) renderSectionPanel();
});
// A slider's number follows the drag; the section changes on release, but for the custom height.
sectionPanel.addEventListener('input', (e) => {
  if (e.target.matches('.sp-custom-height input')) followHeight(e.target);
  if (e.target.matches('.sp-slide input[type="range"], input[type="range"]:has(+ .sp-val)')) e.target.nextElementSibling.value = e.target.value + (e.target.dataset.unit || '');
  if (e.target.matches('.ar-range input[type="range"], .ar-inline input[type="range"]')) e.target.style.setProperty('--p', `${((e.target.value - e.target.min) / (e.target.max - e.target.min)) * 100}%`);
  if (e.target.matches('.ar-range input[type="range"]')) e.target.parentElement.querySelector('input[type="text"]').value = String(+(+e.target.value).toFixed(2));
  if (e.target.matches('.ar-inline input[type="range"]')) e.target.nextElementSibling.value = String(+(+e.target.value).toFixed(2));
  if (e.target.matches('.sp-align-slide')) sectionPanel.querySelector('.sp-align-row input').value = `${e.target.value}px`;
});
// Color rows of the section panel use the same picker as blocks (Reset to theme, five swatches, Custom color).
sectionPanel.addEventListener('click', (e) => {
  const a = e.target.closest('[data-sp-color]');
  if (!a || !secSid()) return;
  if (shapeUi?.section === a.dataset.spColor) { closeShapePop(); return; }
  shapeUi = { kind: 'section', section: a.dataset.spColor, sid: secSid(), custom: null };
  renderShapePop();
});
// Background tab: Add an Image and Remove (P5), one undo step each; Colors tab: Color Theme Editor.
for (const host of [panel, sectionPanel]) {
  // The picture's focal point pad (section-bg-look.js): the canvas follows the drag, the let go is one step.
  const bgCtx = {
    section: () => (secSid() ? S(secSid()) : null),
    phone: () => bp === 'mobile',
    canvasImg: () => sectionEl(secSid())?.querySelector('.section-background > img.section-background-image'),
    snap: () => JSON.stringify(model),
    save: (before, what = 'focal point set') => { const sid = secSid(); renderSectionDom(sid); if (JSON.stringify(model) !== before) commit(before, `Section ${sid} background ${what}`); renderPanel(); if (editSid) renderSectionPanel(); },
  };
  wireBgFocal(host, bgCtx);
  wireBgGradient(host, bgCtx); // Background > Gradient's bar, Angle and type (section-bg-gradient.js)
  wireBgPattern(host, bgCtx); // Background > Pattern's kind, Size and Opacity (section-bg-pattern.js)
  wireBgKenBurns(host, bgCtx); // Background > Image > Slow Zoom (section-bg-kenburns.js)
  wireBgSlides(host, { ...bgCtx, read: (f) => readPicture(f), refuse: (t) => { fail(t); updateUi(); } }); // Background > Slideshow (section-bg-slides.js)
  host.addEventListener('click', (e) => {
    const a = e.target.closest('[data-sbg]');
    if (!a || !secSid()) return;
    e.preventDefault();
    const act = a.dataset.sbg;
    if (act === 'themes') { setSiteStyles(true); ssView = 'ColorTheme'; renderSsPanel(); return; }
    if (act === 'add') { host.querySelector('[data-sbg-file]').click(); return; }
    if (act === 'addVideo') { host.querySelector('[data-sbg-video]').click(); return; }
    if (act === 'addFallback') { host.querySelector('[data-sbg-fallback]').click(); return; }
    const before = JSON.stringify(model);
    const s = S(secSid());
    if (act === 'removeVideo') delete s.bgVideo;
    else if (act === 'removeFallback') delete s.bgFallback;
    else { delete s.bgImage; delete s.bgTint; delete s.bgFocal; delete s.bgFocalMobile; delete s.bgOverlay; }
    renderSectionDom(s.id);
    commit(before, 'Section background image removed');
  });
  host.addEventListener('change', async (e) => {
    const fv = e.target.closest('input[data-sbg-video]');
    const fb = e.target.closest('input[data-sbg-fallback]');
    if (fv && fv.files[0] && secSid()) { await setSectionBgVideo(fv.files[0], 'Section background video set'); return; }
    if (fb && fb.files[0] && secSid()) {
      if (fb.files[0].size > 20 * 1024 * 1024) { fail('That picture is over 20 MB'); updateUi(); return; }
      const pic = await readPicture(fb.files[0]).catch(() => null);
      if (!pic) { fail('That file is not a picture'); updateUi(); return; }
      const before = JSON.stringify(model), s = S(secSid());
      s.bgFallback = pic.src; renderSectionDom(s.id); commit(before, 'Section mobile fallback image set');
      return;
    }
    const f = e.target.closest('input[data-sbg-file]');
    if (!f || !secSid()) return;
    if (f.files[0]) await setSectionBgImage(f.files[0], 'Section background image added');
  });
}
// Add an Image, Add a Video and a file dropped on the Background tab (section-bg-drop.js): one undo step each.
async function setSectionBgImage(file, step) {
  if (file.size > 20 * 1024 * 1024) { fail('That picture is over 20 MB'); updateUi(); return; }
  const pic = await readPicture(file).catch(() => null);
  if (!pic) { fail('That file is not a picture'); updateUi(); return; }
  const s = S(secSid());
  if (!s) return;
  const before = JSON.stringify(model);
  s.bgImage = pic.src; keepTint(s, 'bgTint', pic.tint); renderSectionDom(s.id); commit(before, step);
}
async function setSectionBgVideo(file, step) {
  const src = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(file); });
  const secs = src && await new Promise((ok) => { const v = document.createElement('video'); v.onloadedmetadata = () => ok(v.duration); v.onerror = () => ok(null); v.src = src; });
  if (!secs) { fail('That file is not a video'); updateUi(); return; }
  if (secs > 60) { fail('That video is over 1 minute'); updateUi(); return; }
  const s = S(secSid());
  if (!s) return;
  const before = JSON.stringify(model);
  s.bgVideo = src; renderSectionDom(s.id); commit(before, step);
}
bindSectionBgDrop(sectionPanel, { image: (f) => setSectionBgImage(f, 'Background image dropped'), video: (f) => setSectionBgVideo(f, 'Background video dropped'), refuse: (t) => { fail(t); updateUi(); } });
function chromeSid() { return editSid || sel?.sid || (chromeKeys.alone() && chromeKeys.sid()) || hoverSid; }
// Which of the section's panels is open: Layers, Add Block, Edit Section's or View Layouts'.
function chromeOpen(sid) {
  if (!layersPanel.hidden && layersPanel.dataset.sid === sid) return 'layers';
  if (!addMenu.hidden && addMenu.dataset.sid === sid) return 'add-block';
  if (editSid === sid) return 'edit';
  return layoutsSid === sid ? 'layouts' : null;
}
// Set in place, not by a rebuild, so the pressed button keeps the focus.
function markChromeOpen() {
  const open = chromeOpen(chromeSid());
  for (const b of chrome.querySelectorAll('button[data-sc][aria-expanded]')) b.setAttribute('aria-expanded', String(b.dataset.sc === open));
}
// The chrome fades out over 0.15s when the mouse leaves, and the outline over 0.2s; a gesture takes it away at once
// (SECTIONBAR.json, fade; CAP-U9FADE.json). Add Section takes 0.2s too, on its opacity (CAP-U9ADDFADE.json). Those two fade
// there too, moving to another section and in a gesture, and Add Section on selecting a block: each as a copy left behind
// (CAP-U9CLOSE.json, CAP-U9ADDFADE2.json, CAP-U9ADDFADE3.json). A copy moves with the page. A fade broken off runs back over
// 0.2 s times the way it has come: from 0.5, 100 ms (CAP-U9FADE4B.json, CAP-U9FADE4C.json).
let chromeOut = 0;
let copies = [];
const litNow = (o) => { const c = getComputedStyle(o); return o.classList.contains('sc-outline') ? Number(c.borderTopColor.match(/rgba\(.*, ([\d.]+)\)/)?.[1] ?? 1) : Number(c.opacity); };
function leaveCopy(o, cls, frames, sid = chrome.dataset.key?.split('|')[0]) {
  const gone = o.cloneNode(true);
  const entry = { gone, sid, part: o.dataset.scPart, y: win.scrollY };
  gone.classList.add(cls);
  for (const n of ['data-sc-part', 'data-sc']) gone.removeAttribute(n);
  const lit = litNow(o);
  chrome.after(gone);
  copies.push(entry);
  gone.animate(frames, { duration: 200 * lit, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => { gone.remove(); copies = copies.filter((c) => c !== entry); };
}
function followCopies() { for (const c of copies) c.gone.style.translate = `0 ${c.y - win.scrollY}px`; }
const isOutline = (o) => o.classList.contains('sc-outline');
const litFrame = (o) => (isOutline(o) ? { borderColor: getComputedStyle(o).borderTopColor, offset: 0 } : { opacity: getComputedStyle(o).opacity, offset: 0 });
function runUp(o, frame, lit) { o.style.animation = 'none'; o.animate([frame], { duration: 200 * (1 - lit), easing: 'ease-in-out' }); }
// Back on a section whose pair is still falling: it runs back from there (CAP-U9FADE4.json).
function runCopiesBack(sid) {
  for (const c of copies.filter((x) => x.sid === sid)) {
    const o = chrome.querySelector(`[data-sc-part="${c.part}"]`);
    if (!o) continue;
    runUp(o, litFrame(c.gone), litNow(c.gone));
    c.gone.remove(); copies = copies.filter((x) => x !== c);
  }
}
function addSectionAway() {
  if (chrome.hidden) return;
  for (const o of chrome.querySelectorAll('.sc-add-section')) leaveCopy(o, 'sc-add-gone', [{ opacity: getComputedStyle(o).opacity }, { opacity: 0 }]);
}
function outlineAway() {
  const o = chrome.hidden ? null : chrome.querySelector('.sc-outline');
  if (!o) return;
  leaveCopy(o, 'sc-outline-gone', [{ borderColor: getComputedStyle(o).borderTopColor }, { borderColor: 'transparent' }]);
  addSectionAway();
}
function hideChrome(fade) {
  if (chrome.hidden || (fade && chromeOut)) return;
  clearTimeout(chromeOut); chromeOut = 0;
  if (!fade) { outlineAway(); chrome.classList.remove('is-out'); chrome.hidden = true; return; }
  // Still rising: it falls from there, over 0.2 s times the way it has come (CAP-U9FADE4C.json).
  for (const o of chrome.querySelectorAll('.sc-outline, .sc-add-section')) { const lit = litNow(o); if (lit > 0 && lit < 1) o.animate([litFrame(o), isOutline(o) ? { borderColor: 'transparent' } : { opacity: 0 }], { duration: 200 * lit, easing: 'ease-in-out' }); }
  chrome.classList.remove('is-outline-in', 'is-add-in'); chrome.classList.add('is-out');
  chromeOut = setTimeout(() => { chromeOut = 0; chrome.classList.remove('is-out'); chrome.hidden = true; }, 200);
}
function placeChrome(reopen = false, heightStep = null) {
  phonePeek?.draw(); // the section being edited, at phone width, after each step, hover and selection (phone-peek.js)
  followCopies();
  sectionMulti?.draw(); // picked sections' outlines and chips (section-multi.js)
  // Keys opened alone end once a block is selected or their section is gone; opened on a block, once it is let go.
  { const ks = chromeKeys.sid(); if (ks && (chromeKeys.alone() ? !!sel || !S(ks) : ks !== sel?.sid)) chromeKeys.forget(); }
  const sid = chromeSid();
  const el = sid && doc && sectionEl(sid);
  if (!el || folds.has(sid) || gesture?.type === 'move' || gesture?.type === 'resize') { hideChrome(!el); return; } // a folded section has its bar only
  const k = model.sections.findIndex((x) => x.id === sid);
  const phone = bp === 'mobile';
  // A group leaves the section's chrome on screen (GROUPRESIZE.json); one selected block does not.
  // A press past 10 px counts as the block selected, though it is selected only on let go (CAP-U9FADE4.json, CAP-SELECTLETGO.json).
  const keyed = chromeKeys.sid() === sid;
  const armed = gesture?.type === 'pending' && gesture.armed && gesture.pick?.sid === sid && !gesture.pick.more?.length;
  const blockSelected = !editSid && !marquee && !keyed && ((sel?.sid === sid && !sel.more?.length && !(pressFresh && (!gesture || gesture.type === 'pending'))) || armed);
  const hasLayouts = !phone && !!sectionMix(S(sid));
  const footer = isFooterSection(model, sid);
  // Edit Section open with no room beside the phone: a sheet under the section's card (sectionSheetTop).
  const sheet = phone && editSid === sid && chromeInside(frame.getBoundingClientRect(), stage.getBoundingClientRect());
  const key = `${sid}|${k}|${model.sections.length}|${phone}|${blockSelected}|${hasLayouts}|${footer}|${!!S(sid)?.locked}|${sheet}`;
  const newSection = chrome.hidden || chrome.dataset.key?.split('|')[0] !== sid;
  const appears = newSection || !!chromeOut;
  // With one block selected the outline goes to the section under the pointer, on the same 0.2 s cross, and Layers
  // stays with the block; a press there changes nothing until the let go, which leaves the outline lit (CAP-U9REST2.json,
  // CAP-U9REST3.json). Read on the desktop.
  const oSid = !phone && blockSelected && hoverSid && hoverSid !== sid && sectionEl(hoverSid) ? hoverSid : sid;
  const prevO = chrome.hidden ? null : chrome.dataset.outline;
  const outlineStays = newSection && prevO === sid;
  const outlineMoves = !newSection && !!prevO && prevO !== oSid;
  if (newSection && !outlineStays) outlineAway();
  if (outlineMoves) { const o = chrome.querySelector('.sc-outline'); if (o) leaveCopy(o, 'sc-outline-gone', [{ borderColor: getComputedStyle(o).borderTopColor }, { borderColor: 'transparent' }], prevO); }
  if (chromeOut) { clearTimeout(chromeOut); chromeOut = 0; chrome.classList.remove('is-out'); for (const o of chrome.querySelectorAll('.sc-outline, .sc-add-section')) { const own = o.getAnimations().filter((a) => !(a instanceof CSSTransition || a instanceof CSSAnimation)); if (own.length) { const lit = litNow(o), frame = litFrame(o); own.forEach((a) => a.cancel()); runUp(o, frame, lit); } } }
  // A rebuild in place keeps the outline lit. Coming back during its fade, it runs back from where it is.
  // Selecting a block takes Add Section away, and letting the block go brings it back: both over 0.2 s (CAP-U9ADDFADE3.json).
  if (chrome.dataset.key !== key && !newSection) { if (blockSelected) addSectionAway(); chrome.classList.toggle('is-add-in', chrome.dataset.key?.split('|')[4] === 'true' && !blockSelected); }
  if (chrome.dataset.key !== key) { if (!newSection) chrome.classList.remove('is-outline-in'); chrome.innerHTML = sectionChromeHtml({ first: k === 0, last: k === model.sections.length - 1, phone, blockSelected, layouts: hasLayouts, open: chromeOpen(sid), footer, locked: !!S(sid)?.locked, sheet }); chrome.dataset.key = key; }
  markChromeOpen();
  sectionMulti?.draw(); // the card's count chip
  changes.chrome(chrome.querySelector('[data-sc-part="card"]'), footer ? null : sid); // '3 changes' and Revert Section (changes-view.js)
  { const s = S(sid); if (s) markRowHandle(chrome, s.rows[bp], rowNeed(s)); }
  if (appears) { chrome.classList.remove('is-in'); void chrome.offsetWidth; chrome.classList.add('is-in'); }
  if (newSection) { chrome.classList.remove('is-outline-in', 'is-add-in'); void chrome.offsetWidth; chrome.classList.add('is-add-in'); if (!outlineStays) chrome.classList.add('is-outline-in'); runCopiesBack(sid); }
  if (outlineMoves) { chrome.classList.remove('is-outline-in'); void chrome.offsetWidth; chrome.classList.add('is-outline-in'); runCopiesBack(oSid); }
  sectionNameTag(chrome.querySelector('.sc-outline'), S(oSid)?.name); // its own name, top left (section-name.js)
  const header = k === 0 ? doc.getElementById('header') : null;
  const grid = el.querySelector('.fluid-engine')?.getBoundingClientRect() || null;
  // The Add Section buttons sit on the sum of the rounded heights above, not on the section's edge
  // (parity/findings/ADDSECTIONTOP.json), so they drift off it a little further down a long page.
  const secs = [...el.parentElement.querySelectorAll(':scope > .page-section')];
  const drift = (n) => secs.slice(0, n).reduce((sum, x) => { const h = x.getBoundingClientRect().height; return sum + Math.round(h) - h; }, 0);
  // In Mobile View with the chrome inside the canvas, the phone's width chip draws over it (phone-width.js): Layers and the
  // card stay 8 under it, and Add Section steps right of it.
  const chipQ = phone && document.querySelector('.phone-width.is-inside:not([hidden])')?.getBoundingClientRect(), frQ = frame.getBoundingClientRect();
  const chip = chipQ && chipQ.width ? { left: chipQ.left - frQ.left, right: chipQ.right - frQ.left, top: chipQ.top - frQ.top, bottom: chipQ.bottom - frQ.top } : null;
  // view-fit.js's note strip draws over the chrome: the top Add Section comes below it (sectionChromeLayout's note).
  const fitNote = phone && document.getElementById('view-fit-note'), noteQ = fitNote && !fitNote.hidden ? fitNote.getBoundingClientRect() : null;
  const inCanvas = { floor: Math.max(22, chip ? Math.ceil(chip.bottom + 8) : 0), chip, sheet, note: noteQ ? noteQ.bottom - stage.getBoundingClientRect().top : 0 };
  const L = sectionChromeLayout(el.getBoundingClientRect(), frQ, stage.getBoundingClientRect(), header ? header.getBoundingClientRect().bottom : 0, phone, grid, [drift(secs.indexOf(el)), drift(secs.indexOf(el) + 1)], inCanvas);
  if (oSid !== sid) {
    const hEl = sectionEl(oSid), hHeader = model.sections[0]?.id === oSid ? doc.getElementById('header') : null;
    L.outline = sectionChromeLayout(hEl.getBoundingClientRect(), frame.getBoundingClientRect(), stage.getBoundingClientRect(), hHeader ? hHeader.getBoundingClientRect().bottom : 0, phone, hEl.querySelector('.fluid-engine')?.getBoundingClientRect() || null, [drift(secs.indexOf(hEl)), drift(secs.indexOf(hEl) + 1)], inCanvas).outline;
  }
  chrome.dataset.outline = oSid;
  for (const [part, box] of Object.entries(L)) {
    const node = chrome.querySelector(`[data-sc-part="${part}"]`);
    if (!node) continue;
    for (const [prop, v] of Object.entries(box)) node.style[prop] = `${v}px`;
  }
  chrome.hidden = false;
  if (!phone) chromeClearOfNotice(L);
  avoidSectionButtons();
  if (editSid) {
    // 342px from the window's right edge; on phones 195px right of the canvas (SECTIONBAR.json).
    const st = stage.getBoundingClientRect(), fr = frame.getBoundingClientRect(), q = el.getBoundingClientRect();
    // On phones the panel keeps the top it opened at, and closes once its section's bottom is above the canvas's top
    // (CAP-U9REST.json, CAP-U9REST2.json).
    // On the desktop, while it stays open, it keeps to the band of its section's content box (sectionPanelScrolled).
    const cw = el.querySelector(':scope > .content-wrapper')?.getBoundingClientRect() || q;
    const low = fr.top + cw.top + 1, high = fr.top + cw.bottom + 1 - 476;
    // A replacement can shrink a scrolled section above the frame for one
    // keystroke. Let the field finish before applying the scroll close.
    if (phone ? q.bottom < 0 : heightEdit === null && high < PANEL_BAND_CLOSES_AT) { closeSectionPanel(); return; }
    sectionPanel.classList.toggle('is-under', sheet);
    sectionPanel.classList.toggle('is-sheet', sheet && st.width < 768);
    if (sheet) {
      // Under the card and whatever hangs under it (Fold, the changes chip), to the stage's bottom. Read from the layout, not
      // the boxes drawn: a card drawn again comes in on its own short animation.
      const card = chrome.querySelector('[data-sc-part="card"]');
      const cardBottom = st.top + L.card.top + Math.max(card.offsetHeight, ...[...card.children].filter((e) => e.offsetHeight).map((e) => card.clientTop + e.offsetTop + e.offsetHeight));
      // Under 768 at least SHEET_LEAST tall, or 80 % of the stage where that is less (sectionSheetTop's least).
      const least = st.width < 768 ? Math.min(SHEET_LEAST, Math.round(st.height * 0.8)) : 0;
      const { top, height } = sectionSheetTop({ cardBottom, stageTop: st.top, stageBottom: st.bottom, least });
      // The card's parts and the Layers button that the sheet starts over hide while it is open, so none is pressed or
      // reached by Tab behind it.
      const over = top - st.top - L.card.top;
      for (const e of card.children) e.style.visibility = e.offsetHeight && card.clientTop + e.offsetTop + e.offsetHeight > over ? 'hidden' : '';
      const lb = chrome.querySelector('[data-sc-part="layers"]');
      if (lb) lb.style.visibility = L.layers.top + lb.offsetHeight > top - st.top ? 'hidden' : '';
      sectionPanel.style.left = st.width < 768 ? '0px' : `${st.width - 342}px`;
      sectionPanel.style.top = `${top - st.top}px`;
      sectionPanel.style.maxHeight = st.width < 768 ? '' : `${Math.min(476, height)}px`;
      panelPlace = { sid: editSid, top };
      return;
    }
    sectionPanel.style.maxHeight = '';
    sectionPanel.style.left = `${phone && fr.right - st.left + 195 + 320 <= st.width ? fr.right - st.left + 195 : st.width - 342}px`; // no room beside a phone in a narrow window: Desktop View's place
    const held = panelPlace?.sid === editSid ? panelPlace.top : null;
    // Opening at edit + 49 on the desktop, it starts inside that band: seen on all 9 opens of the scroll walks, not predicted;
    // the openings lower down stay as read (SECTIONBAR.json), above the band.
    const edit = st.top + L.card.top + 7, opened = held === null && sectionPanelTop({ edit, H: window.innerHeight, secTop: fr.top + q.top, secBottom: fr.top + q.bottom, reopenLow: reopen ? low : null });
    const inBand = !reopen && !phone && edit + 49 + 476 <= window.innerHeight - 170;
    // A short Custom section cannot contain the dialog. Anchor it to the
    // wrapper's top, so typing 1 then 19 before 190 brings it back there.
    const custom = S(editSid).height === 'custom' && S(editSid).customHeight != null;
    const place = held === null ? (inBand ? Math.round(Math.min(Math.max(opened, low), high)) : opened)
      : phone ? held : sectionPanelScrolled({ prev: held, H: window.innerHeight, low, high: custom ? Math.max(low, high) : high,
        heightStep, scrolled: q.top < 0 });
    panelPlace = { sid: editSid, top: place, edited: !!heightStep || (place === held && panelPlace.edited) };
    sectionPanel.style.top = `${place - st.top}px`;
  }
}
// Theme colors for the Colors tab tiles, read once from the canvas (site.css lives there).
let themeColors = null;
function readThemeColors() {
  const host = doc.createElement('section');
  host.className = 'page-section';
  host.style.cssText = 'position:absolute;left:-9999px;top:0;width:10px;height:10px;';
  host.innerHTML = '<div class="section-background"></div><h2>x</h2>';
  doc.body.append(host);
  const out = {};
  for (const [, v] of THEMES) {
    host.dataset.sectionTheme = v;
    out[v] = { bg: win.getComputedStyle(host.querySelector('.section-background')).backgroundColor, ink: win.getComputedStyle(host.querySelector('h2')).color };
  }
  host.remove();
  return out;
}
// Phone view (gap review screenshot): faint lines run across the white area at each section
// edge, outside the 428px canvas.
function placePhoneLines() {
  const host = $('phone-lines');
  if (bp !== 'mobile' || !doc) { host.replaceChildren(); return; }
  const fr = frame.getBoundingClientRect(), st = stage.getBoundingClientRect();
  host.replaceChildren(...[doc.getElementById('header'), ...doc.querySelectorAll('main#page .page-section')].filter(Boolean).map((sec) => {
    const y = fr.top - st.top + sec.getBoundingClientRect().bottom;
    const line = document.createElement('div');
    line.className = 'phone-line';
    line.style.top = `${Math.round(y)}px`;
    return line;
  }).filter((l) => parseFloat(l.style.top) > fr.top - st.top && parseFloat(l.style.top) < st.height));
}
function renderSectionPanel() {
  if (!editSid || !S(editSid)) { editSid = null; sectionPanel.hidden = true; return; }
  const s = S(editSid);
  themeColors = themeColors || readThemeColors();
  const top = sectionPanel.scrollTop, keep = panelKeyed ? keptControl(sectionPanel) : null;
  const shownAs = panelFlat === s.id && s.flat && s.height === 'custom' ? { ...s, height: 'small', customHeight: undefined } : s;
  sectionPanel.innerHTML = sectionPanelHtml(shownAs, { tab: sectionTab, bp, gapKind: gapKind(s), fill: fillScreen(s), minRows: Math.max(1, ...s.blocks.map((b) => b.layout[bp].area[2] - 1)), restack: bp === 'mobile' && mayRestack(s) && showsRestack(s), themes: THEMES, themeColors, view: secView, more: secMore, filterOpen, tipOpen, styleCopied: !!copiedStyle, anims: animatedBlocks(s, (b) => lay(b).z).map((b) => ({ id: b.id, label: layerLabel(b), animations: animRowsOf(b) })) });
  sectionPanel.hidden = false;
  sectionPanel.scrollTop = top;
  const [range, field] = sectionPanel.querySelectorAll('.sp-custom-height input');
  if (range && heightShown?.[0] === s.id) { range.value = heightShown[1]; field.value = heightShown[2]; }
  if (segShown?.[0] === s.id) for (const [a, v] of Object.entries(segShown[1])) for (const b of sectionPanel.querySelectorAll(`[data-sact="${a}"]`)) { b.classList.toggle('is-on', b.dataset.v === v); b.setAttribute('aria-pressed', String(b.dataset.v === v)); }
  if (keep) sectionPanel.querySelector(keep)?.focus({ preventScroll: true });
}
// A key on a slider or a button of Edit Section draws the panel again: the focus stays on that control, so the next key
// reaches it too (J14). A pointer press ends it, so a drag or a click leaves the focus as before.
function keptControl(p) {
  const a = document.activeElement;
  if (!a || a === p || !p.contains(a)) return null;
  const q = (k, v) => `[${k}="${CSS.escape(v)}"]`;
  if (a.matches('input[type="range"][data-act]')) return `input[type="range"]${q('data-act', a.dataset.act)}`;
  if (a.matches('button[data-sact]')) return `button${q('data-sact', a.dataset.sact)}${a.dataset.v != null ? q('data-v', a.dataset.v) : ''}${a.dataset.k != null ? q('data-k', a.dataset.k) : ''}`;
  return null;
}
function closeSectionPanel(shown = '') { if (!editSid) return; settleHeight(shown); editSid = null; panelPlace = null; renderSectionPanel(); placeChrome(); }
// View Layouts (parity/findings/CAP-VIEWLAYOUTS.json): stays open through picks, each one undo step.
const layoutsPanel = $('layouts-panel');
let layoutsPlace = null;
let layoutsSid = null, layoutsMix = null, layoutsPicked = null, layoutsLast = null, layoutsPicks = 0, layoutsOrder = [], layoutsBase = null, layoutsLook = null, layoutsPress = false;
let layoutsPreview = null, layoutsHover = false; // the hovered or focused tile's layout drawn on the section { sid, n, el }; the pointer on a tile
// Roles stay with the blocks as they were on opening: a pick puts them in phone order.
const openedMix = (s = S(layoutsSid)) => sectionMix({ blocks: [...s.blocks].sort((a, b) => layoutsOrder.indexOf(a.id) - layoutsOrder.indexOf(b.id)) });
// A tile's colors: the section's own, as on opening, or those of the theme a layout turns it to.
function readLayoutsLook() {
  const el = sectionEl(layoutsSid), css = (e) => doc.defaultView.getComputedStyle(e);
  let bg = el; // the tile's background: the nearest painted one
  while (bg.parentElement && css(bg).backgroundColor === 'rgba(0, 0, 0, 0)') bg = bg.parentElement;
  layoutsLook = { bg: css(bg).backgroundColor, ink: css(el).color };
}
function renderLayouts() {
  const css = (e) => doc.defaultView.getComputedStyle(e);
  const look = (turn) => {
    if (!turn) return layoutsLook;
    const t = doc.createElement('section'); t.className = 'page-section'; t.dataset.sectionTheme = layoutTheme(layoutsBase.theme); doc.body.append(t);
    const c = css(t), out = { bg: c.getPropertyValue('--section-bg').trim() || layoutsLook.bg, ink: c.getPropertyValue('--heading-color').trim() || layoutsLook.ink };
    t.remove();
    return out;
  };
  layoutsPanel.innerHTML = layoutsPanelHtml(layoutsMix, layoutsPicked, look, S(layoutsSid) && layoutsMix.list.length ? layoutShown(S(layoutsSid), layoutsMix, layoutsLast) : null, layoutHeld(S(layoutsSid)));
}
// Undo and Redo leave the panel open, even with every block gone: it then lists nothing (CAP-U10UNDOPAST.json).
// The mark goes unless the section shows the last pick (CAP-U10WALK2.json). A section that shows no layout starts over.
function syncLayouts() {
  if (!layoutsSid) return;
  const s = S(layoutsSid);
  if (!s) { closeLayouts(); return; }
  if (!s.blocks.length) { layoutsMix = { list: [], by: {} }; layoutsPicked = null; renderLayouts(); return; }
  const mix = openedMix();
  if (!mix) { closeLayouts(); return; }
  const top = layoutsPanel.querySelector('.lo-list').scrollTop;
  layoutsMix = mix;
  const shown = layoutShown(s, mix, layoutsLast);
  layoutsPicked = shown === layoutsLast ? shown : null;
  if (shown == null) { layoutsBase = sectionLook(s); readLayoutsLook(); }
  renderLayouts();
  layoutsPanel.querySelector('.lo-list').scrollTop = top;
}
function openLayouts(sid) {
  closeFloating();
  layoutsSid = sid; layoutsPicks = 0; layoutsOrder = S(sid).blocks.map((b) => b.id); layoutsBase = sectionLook(S(sid)); layoutsMix = openedMix();
  // Opening on a layout marks it, but not one that turns the theme: a pick would turn it again (CAP-U10READ4.json, CAP-U10READ6.json).
  const shown = layoutShown(S(sid), layoutsMix, null);
  layoutsPicked = layoutsLast = shown != null && !layoutsMix.list[shown].style?.theme ? shown : null;
  layoutsPanel.hidden = false;
  // The same place as Edit Section's panel (CAP-VIEWLAYOUTS.json, panelTop).
  const fr = frame.getBoundingClientRect(), q = sectionEl(sid).getBoundingClientRect();
  // From the card's set place: it may still be sliding in.
  const editAt = stage.getBoundingClientRect().top + parseFloat(chrome.querySelector('[data-sc-part="card"]').style.top) + 7;
  // A divider's own height doesn't count: the panel goes by the section above it (CAP-U10READ6.json, 248 at 763.6 with one).
  // Below the first section, then no lower than its band's high edge (rule O, CAP-U10OPEN.json): V opens at 341, not
  // U9's 380. A short first section hangs out below that edge (CAP-VIEWLAYOUTS.json, 562 and 603.1 at H 1000): why is not read.
  const cw = sectionEl(sid).querySelector(':scope > .content-wrapper')?.getBoundingClientRect() || q;
  const opened = sectionPanelTop({ edit: editAt, H: window.innerHeight, secTop: fr.top + q.top, secBottom: fr.top + q.bottom - dividerPx(S(sid)) });
  const top = layoutsOpenTop({ opened, low: fr.top + cw.top + 1, high: fr.top + cw.bottom + 1 - 476,
    H: window.innerHeight, first: model.sections[0]?.id === sid, secTop: fr.top + q.top, divider: S(sid).divider });
  layoutsPlace = { top };
  layoutsPanel.style.top = `${layoutsPlace.top}px`;
  readLayoutsLook();
  renderLayouts();
  markChromeOpen();
}
function closeLayouts() { unpreviewLayouts(); layoutsSid = null; layoutsPanel.hidden = true; markChromeOpen(); }
const dividerPx = (s) => (s.divider ? ((s.dividerHeight ?? 6) / 100) * frame.getBoundingClientRect().width : 0);
// The panel follows the wrapper before the paragraph's row step.
// CAP-U10PANEL-A/B: the same six-row tile, even when the preceding
// card shortens it by a row. In a centred section the wrapper then
// starts half a pitch lower. A divider is outside the wrapper.
function pickMovesLayouts() {
  const fr = frame.getBoundingClientRect(), el = sectionEl(layoutsSid);
  const cw = el.querySelector(':scope > .content-wrapper').getBoundingClientRect();
  const s = S(layoutsSid), tile = layoutsMix.list[layoutsPicked];
  let low = fr.top + cw.top + 1;
  const high = fr.top + cw.bottom + 1 - 476;
  if (low > high && layoutsMix.key === 'p1' && tile.step && tile.rows > s.rows.desktop && el.classList.contains('vertical-alignment--middle')) {
    const fe = feEl(layoutsSid);
    const pitch = rowFloor(fe) + measure(fe).rg;
    const floor = fr.top + el.getBoundingClientRect().top + 140;
    low = Math.max(floor, low - (tile.rows - s.rows.desktop) * pitch / 2);
  }
  layoutsPlace.top = layoutsPickTop({ top: layoutsPlace.top, low, high, secTop: fr.top + el.getBoundingClientRect().top,
    first: model.sections[0] === s, key: layoutsMix.key, rows: s.rows.desktop, scrolling: !!tile.scroll,
    afterEdit: layoutsPicks === 1 && editSectionOpened.has(layoutsSid) });
  layoutsPanel.style.top = `${layoutsPlace.top}px`;
}
// While the page scrolls it keeps to the band of its section's content box, by Edit Section's rule (sectionPanelScrolled),
// and closes on it: U9's frozen band rule, checked on View Layouts with predictions pushed first, 300 of 300 steps
// (CAP-U10BAND-PREDICT.json, CAP-U10BAND2.json).
function placeLayouts() {
  const el = layoutsSid && sectionEl(layoutsSid);
  if (!el) return;
  const fr = frame.getBoundingClientRect(), q = el.getBoundingClientRect();
  const cw = el.querySelector(':scope > .content-wrapper')?.getBoundingClientRect() || q;
  const low = fr.top + cw.top + 1, high = fr.top + cw.bottom + 1 - 476;
  if (high < PANEL_BAND_CLOSES_AT) { closeLayouts(); return; }
  layoutsPlace.top = sectionPanelScrolled({ prev: layoutsPlace.top, H: window.innerHeight, low, high });
  layoutsPanel.style.top = `${layoutsPlace.top}px`;
}
// A Text's lines: the distinct line boxes of its words (a pre's line-height may be 'normal'). Words of another size on
// the same line sit a few px apart; a new line starts more than half a line lower.
function countLines(el) {
  const d = frame.contentDocument, tops = [], walk = d.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = d.createRange();
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    if (!t.data.trim()) continue;
    r.selectNodeContents(t);
    for (const x of r.getClientRects()) if (x.height > 0) tops.push(x.top);
  }
  tops.sort((a, b) => a - b);
  return tops.filter((y, i) => !i || y - tops[i - 1] > 8).length || 1;
}
const textOf = (b) => blockEl(b.id)?.querySelector('.sqs-html-content');
// A Text's lines at ten columns of its section's grid, no padding: a hidden copy of its words beside it. None on a grid
// of ten tracks or fewer (the phone view): the paragraph list's word table is not used there.
function wordsAt(sid) {
  return (b) => {
    const el = textOf(b), fe = sectionEl(sid)?.querySelector('.fluid-engine');
    if (!el || !fe) return null;
    const m = measure(fe);
    if (m.colEnd.length <= 10) return null;
    const c = el.cloneNode(true);
    Object.assign(c.style, { position: 'absolute', visibility: 'hidden', left: '0', top: '0', width: `${m.colEnd[10] - m.colStart[1]}px`, padding: '0', boxSizing: 'border-box' });
    el.parentNode.appendChild(c);
    const n = countLines(c);
    c.remove();
    return n;
  };
}
// A preview and a committed pick measure the same content at its new width. When
// testing for spare space, use the paragraph's own line height, including site styles.
function fitDrawnLayout(s, mix, n, fit) {
  const fe = feEl(s.id), { rg } = measure(fe);
  const contentH = (b, extraLine) => {
    const box = blockEl(b.id)?.querySelector('.sqs-block-content');
    if (!box) return 0;
    const line = extraLine && box.querySelector('p');
    return box.getBoundingClientRect().height + (line ? parseFloat(win.getComputedStyle(line).lineHeight) || 0 : 0);
  };
  fitLayout(s, mix, n, contentH, { ...fit, words: wordsAt(s.id), rg, pitch: rowFloor(fe) + rg }, !layoutsPicks);
}
// Read only for the ambiguous return through layout 3. The same snapshot
// is available to hover, keyboard preview and click, including after Redo.
function priorLayout() {
  const before = undoStack.at(-1);
  const s = before && JSON.parse(before).sections.find((x) => x.id === layoutsSid);
  const mix = s && openedMix(s);
  return mix?.key === layoutsMix.key ? layoutShown(s, mix, null) : null;
}
layoutsPanel.addEventListener('click', (e) => {
  const t = e.target.closest('[data-layout]');
  const mix = t && S(layoutsSid) && openedMix();
  if (!mix) return;
  if (layoutHeld(S(layoutsSid))) { unpreviewLayouts(); note(sayLocked(document, LOCK_NOTE)); return; } // a locked block stays (block-lock.js)
  unpreviewLayouts(); // the lines below are read off the section as it is
  const before = JSON.stringify(model), top = layoutsPanel.querySelector('.lo-list').scrollTop;
  layoutsPicked = layoutsLast = Number(t.dataset.layout);
  // As drawn before the pick, and at ten columns (countLines, wordsAt).
  const lines = (b) => { const el = textOf(b); return el ? countLines(el) : 1; };
  const words = wordsAt(layoutsSid);
  const fit = applyLayout(S(layoutsSid), mix, layoutsPicked, layoutsBase, lines, words, newId, priorLayout);
  // A fitted pick: draw it at its new place, then fit its end line to the content (fitLayout), in the same step.
  if (fit) {
    renderSectionDom(layoutsSid);
    fitDrawnLayout(S(layoutsSid), mix, layoutsPicked, fit);
  }
  layoutsPicks++;
  if (sel?.sid === layoutsSid) select(null);
  commit(before, `Layout ${layoutsPicked + 1}`, false, before, layoutsSid);
  renderAll();
  pickMovesLayouts();
  layoutsMix = openedMix();
  renderLayouts();
  layoutsPanel.querySelector('.lo-list').scrollTop = top;
});
// A tile hovered or focused shows its layout on the section (ours, not read on the oracle): a copy of the section takes it,
// as a press would, and only that copy is drawn; the model and the undo steps stay as they are. Leaving the panel, Escape,
// closing or a press draws the section again. A tile not built, or the layout the section shows, shows the section as it is.
// A redraw of the section in between (Undo, say) already drew it as stored: the preview's own element is gone then.
function unpreviewLayouts() {
  const p = layoutsPreview;
  layoutsPreview = null;
  if (p && S(p.sid) && sectionEl(p.sid) === p.el) renderSectionDom(p.sid);
}
function previewLayout(n) {
  const s = layoutsSid && S(layoutsSid), mix = s && openedMix();
  if (!mix || n == null || !mix.list[n] || mix.list[n].unbuilt || layoutHeld(s) || n === layoutShown(s, mix, layoutsLast)) { unpreviewLayouts(); return; }
  if (layoutsPreview?.n === n && layoutsPreview.el === sectionEl(layoutsSid)) return;
  unpreviewLayouts();
  const lines = (b) => { const el = textOf(b); return el ? countLines(el) : 1; };
  const words = wordsAt(layoutsSid);
  const copy = structuredClone(s), k = model.sections.indexOf(s), cmix = openedMix(copy);
  const fit = applyLayout(copy, cmix, n, layoutsBase, lines, words, newId, priorLayout);
  // Drawn in the copy's place for a moment, the stored section put back in the model before anything else runs. No
  // selection is drawn: a block the layout drops may be the selected one.
  const draw = () => { const tmp = doc.createElement('div'); tmp.innerHTML = renderSection(copy, model); releaseRaw(tmp); sectionEl(copy.id).replaceWith(tmp.firstElementChild); decorate(copy.id); };
  model.sections[k] = copy;
  try {
    draw();
    if (fit) {
      fitDrawnLayout(copy, cmix, n, fit);
      draw();
    }
  } finally { model.sections[k] = s; }
  fitHeader();
  layoutsPreview = { sid: layoutsSid, n, el: sectionEl(layoutsSid) };
}
const tileAt = (el) => el?.closest?.('#layouts-panel li')?.querySelector('.lo-tile');
const focusedTile = () => { const t = tileAt(document.activeElement); return t && !t.disabled ? Number(t.dataset.layout) : null; };
layoutsPanel.addEventListener('mouseover', (e) => { const t = tileAt(e.target); if (!t) return; layoutsHover = true; previewLayout(t.disabled ? null : Number(t.dataset.layout)); });
layoutsPanel.addEventListener('mouseleave', () => { layoutsHover = false; previewLayout(focusedTile()); });
layoutsPanel.addEventListener('focusin', (e) => { const t = tileAt(e.target); if (t) previewLayout(t.disabled ? null : Number(t.dataset.layout)); });
layoutsPanel.addEventListener('focusout', (e) => { if (!layoutsHover && !tileAt(e.relatedTarget)) previewLayout(null); });
// The tiles from the keyboard (layouts-keys.js); after the click above, so a key pick keeps the focus on its tile.
layoutsPanelKeys(layoutsPanel);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && layoutsSid) { e.preventDefault(); closeLayouts(); } });
// A press outside closes it, Undo and Redo don't, and the section's own buttons only close it: they take no press while it is open.
document.addEventListener('mousedown', (e) => {
  if (!layoutsSid || layoutsPanel.contains(e.target) || e.target.closest('#undo, #redo')) return;
  if (e.target.closest('#section-chrome')) layoutsPress = true;
  closeLayouts();
});
function openEditSection(sid, { restore = false } = {}) {
  const s = S(sid);
  let reopen = false;
  if (!restore && editSid !== sid && editSectionOpened.has(sid) && bp === 'desktop' && s.height === 'custom' && s.customHeight > 0 && !s.flat) {
    const q = sectionEl(sid)?.getBoundingClientRect();
    // U14 reopens with the section's top aligned to the canvas.
    if (q && Math.abs(q.top) <= 1) {
      reopen = true;
      const scroll = sectionPanelReopenScroll(q.height, win.innerHeight);
      if (scroll) win.scrollTo({ top: win.scrollY + q.top + scroll, behavior: 'instant' });
    }
  }
  // Mobile View with no room beside the phone: the section's top comes up to the canvas's top, so the section is in the
  // strip above the sheet, its card held there (sectionSheetTop).
  if (!restore && bp === 'mobile' && chromeInside(frame.getBoundingClientRect(), stage.getBoundingClientRect())) {
    const q = sectionEl(sid)?.getBoundingClientRect();
    if (q && q.top > 0) win.scrollTo({ top: win.scrollY + q.top, behavior: 'instant' });
  }
  editSectionOpened.add(sid);
  editSid = sid; segShown = null; panelFlat = s.flat ? sid : null; heightShown = heightNaN.has(sid) && heightNaN.get(sid) === s.customHeight ? [sid, '', ''] : null; panelPlace = null; sectionTab = 'Design'; customGap = false; secView = null; secMore = {}; filterOpen = tipOpen = false; closeAddMenu(); renderSectionPanel(); placeChrome(reopen); sectionPanel.focus({ preventScroll: true });
}
const newId = () => Math.random().toString(16).slice(2, 14).padEnd(12, '0') + Date.now().toString(16).slice(-12);
chrome.addEventListener('mousedown', (e) => e.preventDefault());
chrome.addEventListener('click', (e) => {
  if (layoutsPress) { layoutsPress = false; return; }
  const btn = e.target.closest('button[data-sc]');
  const sid = chromeSid();
  if (e.shiftKey && e.target.closest('[data-sc-part="card"]') ? sectionMulti?.toggle(sid) : btn && sectionMulti?.act(btn.dataset.sc, sid)) return; // several sections (section-multi.js)
  if (!btn || !sid || btn.classList.contains('is-off')) return;
  const act = btn.dataset.sc;
  if (isFooterSection(model, sid) && !FOOTER_ACTS.has(act)) return; // the footer is one for the whole site (footer-edit.js)
  const k = model.sections.findIndex((x) => x.id === sid);
  // Edit Section opens with the focus on its panel, a dialog labelled 'Section editor form' (CAP-T12SECTABS.json 'opened', S1 and
  // S2, R1 and R2 alike; read again in rowC's End reads). Not read: Edit Section pressed by a key; a ring on the panel (ours draws none).
  if (act === 'edit') { openEditSection(sid); return; }
  if (act === 'desktop') { deskForBlocks(sid, btn); return; } // the phone card's Switch to Desktop View to add blocks
  if (act === 'revert-section') { revertSection(sid); return; } // Changes (changes-view.js)
  if (act === 'revert-block') { revertBlockAt(sid, sel?.sid === sid ? sel.bid : null); return; } // block-revert.js
  // Add Block and Layers open over the section's top left (oracle screenshots: the Add Block
  // panel at the Layers box plus 5px, the Layers panel under the Layers button).
  const pill = chrome.querySelector('[data-sc-part="layers"]').getBoundingClientRect(), st = stage.getBoundingClientRect();
  if (act === 'add-block') {
    if (S(sid).locked) { sayHeld(); return; }
    closeFloating();
    addMenu.innerHTML = addMenuHtml();
    addMenu.style.left = `${pill.left - st.left + 5}px`; addMenu.style.top = `${pill.top - st.top + 1}px`;
    addMenu.dataset.sid = sid; delete addMenu.dataset.cell; delete addMenu.dataset.box; addMenu.hidden = false;
    // Under an unsaved-draft notice still up, the menu opens 8 px under it where it would lie under it (scout 18): at 1024
    // the notice covered the right end of Search, which takes the focus.
    { const n = document.querySelector('.draft-bar')?.getBoundingClientRect(), m = addMenu.getBoundingClientRect();
      if (n?.height && m.left < n.right && m.right > n.left && m.top < n.bottom + 8) addMenu.style.top = `${noticeClear(st)}px`; }
    addMenu.querySelector('input')?.focus();
    markChromeOpen();
    return;
  }
  if (act === 'layers') {
    closeFloating();
    layersPanel.dataset.sid = sid;
    layersPanel.dataset.openerSid = sid;
    layersFilter.reset();
    layersFold.reset();
    renderLayersPanel();
    layersPanel.style.left = `${pill.left - st.left}px`;
    layersPanel.style.top = `min(${pill.bottom - st.top + 11}px, max(0px, calc(100% - 144px)))`;
    layersPanel.hidden = false;
    markChromeOpen();
    // By a key (Enter or Space on Open Layers Panel) the focus goes to Filter blocks, not 7 Tabs away behind the block
    // toolbar; Escape gives it back to the button. A press leaves the focus where it was (scout 7 slice 6; ours), except in
    // a window under 768 px: there the card, and the button in it, hide while Layers is open (editor-shell.css), which left
    // the focus on <body> after a tap or a click. It goes to Filter blocks too (scout 12, slice 5).
    if (e.detail === 0 || matchMedia('(max-width: 767.98px)').matches) layersPanel.querySelector('.lp-filter')?.focus({ preventScroll: true });
    return;
  }
  if (act === 'add-section-above' || act === 'add-section-below') { if (e.altKey) quickAdd.add(sid, act.endsWith('below')); else openAddSection(sid, act.endsWith('below'), btn); return; } // Alt: a blank one at once (addsec-quick.js)
  // Save Section asks for the name first, the first words filled in (save-section-name.js).
  if (act === 'save') { openSaveName({ opener: btn, name: sectionName(S(sid), blockWords), save: (name, how) => { if (S(sid)) saveSection(sid, name, how); }, taken: savedTaken, again: () => chrome.querySelector('button[data-sc="save"]') }); return; }
  if (act === 'fold') { foldSection(sid, e.altKey); return; } // Alt: every other section (section-fold.js)
  if (act === 'layouts') { if (!btn.hasAttribute('data-unbuilt')) openLayouts(sid); else { note('View Layouts: not built for these blocks'); updateUi(); } return; }
  // The lock: one undo step; a locked section, or the one it would trade places with, is not moved or removed (section-lock.js).
  if (act === 'lock') { const before = JSON.stringify(model); note(toggleSectionLock(S(sid))); commit(before, btn.getAttribute('aria-label') + ' ' + sid); placeChrome(); return; }
  if ((act === 'up' || act === 'down' || act === 'remove') && [S(sid), act === 'up' ? model.sections[k - 1] : act === 'down' ? model.sections[k + 1] : null].some((x) => x?.locked)) { sayHeld(); return; }
  const before = JSON.stringify(model);
  if (act === 'up' && k > 0) [model.sections[k - 1], model.sections[k]] = [model.sections[k], model.sections[k - 1]];
  if (act === 'down' && k < model.sections.length - 1) [model.sections[k + 1], model.sections[k]] = [model.sections[k], model.sections[k + 1]];
  if (act === 'duplicate') {
    const copy = copySectionIds(JSON.parse(JSON.stringify(model.sections[k])), model.sections, newId);
    model.sections.splice(k + 1, 0, copy);
  }
  if (act === 'remove') {
    sectionsRemoved.keep(model.sections[k], sectionName(model.sections[k], blockWords)); // Add a Section's Removed list (section-trash.js)
    model.sections.splice(k, 1);
    if (sel?.sid === sid) sel = null;
    if (editSid === sid) editSid = null;
    hoverSid = null;
  }
  if (JSON.stringify(model) === before) return;
  renderAll();
  renderSectionPanel();
  commit(before, `${btn.getAttribute('aria-label')} ${sid}`);
  if (act === 'remove') { removedNote.show('Removed a section'); return; }
  // The moved section, or the new copy with its chrome and outline, comes into view; a key press keeps the focus (section-moves.js).
  if (act === 'duplicate') hoverSid = model.sections[k + 1].id;
  placeChrome();
  if (keepSectionInView(sectionEl(act === 'duplicate' ? hoverSid : sid), frame.contentWindow)) placeChrome();
  if (e.detail === 0) refocusChrome(chrome, act);
});
// Fold, or with Alt fold every other section (section-fold.js): nothing in the page changes. A selected block in a folded
// section lets go, as does an Edit Section panel on it.
function foldSection(sid, others) {
  if (editing) finishTextEdit();
  folds.fold(sid, others ? model.sections.map((s) => s.id) : null);
  closeFloating();
  if (sel && folds.has(sel.sid)) select(null);
  if (editSid && folds.has(editSid)) closeSectionPanel();
  for (const s of model.sections) folds.draw(sectionEl(s.id), s);
  placeChrome();
}
// Find on the canvas (find-blocks.js): each match selected in turn, its section brought into view; Escape leaves the
// focus on the selected block, so the arrows and the toolbar act on it. Its Replace and Replace All are one undo step each.
const findBar = blockFind(stage, {
  model: () => model,
  words: blockWords,
  site: siteFind({ current: () => page, start: async (name) => (name ? pageStart(name) : demoModel()), go: (href) => goPage(href), words: blockWords }), // All pages (find-pages.js)
  shown: (sid, b) => sectionEditable(model, sid) && !b?.layout?.[bp]?.hidden, // a block hidden in this view, or outside the part being edited, is no match
  select: (sid, bid) => { if (!S(sid) || !B(sid, bid)) return; if (folds.open(sid)) renderSectionDom(sid); select({ sid, bid }); }, // a folded section opens (section-fold.js)
  reveal: (sid) => { if (sectionEl(sid) && keepSectionInView(sectionEl(sid), frame.contentWindow)) placeChrome(); placeToolbar(); },
  back: () => { const b = sel && blockEl(sel.bid); frame.focus({ preventScroll: true }); b?.focus({ preventScroll: true }); },
  change: (fn) => { if (editing) finishTextEdit(); const before = JSON.stringify(model), label = fn(model); renderAll(); commit(before, label); },
  // Every match's ring and edge mark (find-marks.js): the canvas's box in the stage, and each block's in the canvas's view.
  frame: () => { const fr = frame.getBoundingClientRect(), st = stage.getBoundingClientRect(); return { left: fr.left - st.left, top: fr.top - st.top, width: fr.width, height: fr.height, page: doc ? doc.documentElement.scrollHeight : 0 }; },
  where: (h) => {
    const b = S(h.sid) && B(h.sid, h.bid), el = b && doc && !b.layout?.[bp]?.hidden && !folds.has(h.sid) && blockEl(h.bid);
    const q = el?.getBoundingClientRect();
    if (!q || (!q.width && !q.height)) return null;
    return { box: { left: q.left, top: q.top, width: q.width, height: q.height }, top: q.top + frame.contentWindow.scrollY };
  },
});
// Check Page (page-check.js): a row selects its block, brings it into view and opens the panel tab that fixes it; a Words
// row on a Text opens it for writing with those words selected. A heading row's Fix is one step (page-check-fix.js).
pageCheck = bindPageCheck($('dev-pop'), frame, { model: () => model, words: blockWords, blockEl, busy: () => !!gesture || document.body.classList.contains('is-preview'), fix: (r) => { const b = S(r.sid) && B(r.sid, r.bid); if (!b) return; if (editing) finishTextEdit(); if (r.view && r.view !== bp) setBp(r.view); select({ sid: r.sid, bid: r.bid }); if (blockEl(r.bid) && keepSectionInView(blockEl(r.bid), frame.contentWindow)) placeChrome(); placeToolbar(); if (r.words && b.type === 'text') { frame.focus({ preventScroll: true }); startTextEdit(r.sid, r.bid); if (editing) selectWords(editing.ce, r.words); return; } if (!r.tab) { frame.focus({ preventScroll: true }); blockEl(r.bid)?.focus({ preventScroll: true }); return; } openEdit(b); designTab = r.tab; updateUi(); (blockPanel.querySelector(r.field) || blockPanel).focus({ preventScroll: true }); }, fillAlt: () => altList?.open(), step: (label, edit) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); for (const sid of edit(model)) renderSectionDom(sid); commit(before, label); } });
// Alt Text (alt-list.js): every picture's alt box in one list; a box's words or a Decorative switch are one undo step, and a
// press on a thumbnail selects that block on the canvas.
altList = bindAltList($('dev-pop'), { model: () => model, words: blockWords, busy: () => !!gesture || document.body.classList.contains('is-preview'), change: (sid, bid, fn, label) => { const b = S(sid) && B(sid, bid); if (!b) return; const before = JSON.stringify(model); fn(b); renderSectionDom(sid); commit(before, label); }, select: (sid, bid) => { if (!(S(sid) && B(sid, bid))) return; if (editing) finishTextEdit(); select({ sid, bid }); if (blockEl(bid) && keepSectionInView(blockEl(bid), frame.contentWindow)) placeChrome(); placeToolbar(); } });
// The Sections list (section-outline.js): a row's move takes the section to any place in one undo step, as Move Up and
// Move Down do one place at a time, and brings it into view outlined; a press on a row shows its section the same way.
const showSection = (sid) => {
  if (!S(sid) || !sectionEl(sid)) return;
  hoverSid = sid; placeChrome();
  if (keepSectionInView(sectionEl(sid), frame.contentWindow)) placeChrome();
};
// Alt+press on Add Section, Alt+Shift+N: a blank section at once, Add Block open on it with the focus in Search (addsec-quick.js).
const quickAdd = bindQuickAdd({
  model: () => model,
  ok: (sid) => !!(sid && S(sid) && sectionEl(sid) && !isFooterSection(model, sid) && sectionEditable(model, sid) && !document.body.classList.contains('is-preview')),
  newId,
  before: () => { if (editing) finishTextEdit(); closeFloating(); closeSectionPanel(); if (!addSectionPanel.hidden) closeAddSection(false); },
  commit: (before, label) => commit(before, label),
  render: () => renderAll(),
  reveal: (sid) => {
    sectionEl(sid)?.scrollIntoView({ block: 'center', behavior: 'instant' });
    select(null); chromeKeys.forget(); hoverSid = sid; placeChrome();
    chrome.querySelector('button[data-sc="add-block"]')?.click();
  },
});
// A row's name is given from the row (section-name.js): one undo step; an empty name gives the section its first words back.
bindSectionRename($('section-outline'), { rename: (sid, name) => {
  const s = S(sid);
  if (!s || (s.name || '') === name) return;
  if (editing) finishTextEdit();
  const before = JSON.stringify(model);
  if (name) s.name = name; else delete s.name;
  commit(before, `Renamed section ${sid}`);
} });
pageMap = bindPageMap(stage, frame, { sections: () => model.sections, selectedSid: () => sel?.sid ?? null, name: (s) => sectionName(s, blockWords, { first: true }), sectionEl: (sid) => doc && sectionEl(sid) });
sectionMulti = bindSectionMulti({
  model: () => model,
  can: (sid) => model.sections.some((s) => s.id === sid) && !isFooterSection(model, sid),
  change: (label, fn) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); fn(model); if (JSON.stringify(model) === before) return; renderAll(); renderSectionPanel(); commit(before, label); placeChrome(); },
  copy: (s, all) => copySectionIds(JSON.parse(JSON.stringify(s)), all, newId),
  gone: (s) => { sectionsRemoved.keep(s, sectionName(s, blockWords)); if (sel?.sid === s.id) sel = null; if (editSid === s.id) editSid = null; hoverSid = null; },
  held: () => sayHeld(),
  removed: (n) => removedNote.show(`Removed ${n} sections`),
  sectionEl: (sid) => doc && sectionEl(sid),
  card: () => (chrome.hidden ? null : chrome.querySelector('[data-sc-part="card"]')),
  redraw: () => { placeChrome(); sectionOutline?.refresh(); },
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') sectionMulti.clear(); });
sectionOutline = bindSectionOutline($('sections-toggle'), $('section-outline'), {
  sections: () => model.sections,
  picked: () => sectionMulti.ids(), // Shift+press on a row picks its section (section-multi.js)
  pick: (sid) => sectionMulti.toggle(sid),
  words: blockWords,
  thumbs: bindSectionThumbs({ model: () => model, view: () => bp }).fill, // each row's picture (section-thumbs.js)
  move: (from, to) => {
    if (editing) finishTextEdit();
    if (model.sections[from]?.locked) { sayHeld(); return; } // a locked section stays (section-lock.js)
    const before = JSON.stringify(model);
    const [s] = model.sections.splice(from, 1);
    model.sections.splice(to, 0, s);
    renderAll();
    commit(before, `Moved section ${s.id}`);
    showSection(s.id);
  },
  show: showSection,
  // A row's eye: Edit Section's Hide on Published Page switch (act 'hidden'), one undo step, the canvas fading at once.
  toggleHidden: (sid) => {
    const s = S(sid);
    if (!s) return;
    if (editing) finishTextEdit();
    const before = JSON.stringify(model);
    if (s.hidden) delete s.hidden; else s.hidden = true;
    renderSectionDom(sid);
    commit(before, `Section ${sid} hidden set to ${!!s.hidden}`);
  },
  // A row's menu (outline-menu.js): Duplicate, Remove and Copy Link to Section, as the section's own buttons and menu do them.
  duplicate: (sid) => listSectionAct('duplicate', sid), remove: (sid) => listSectionAct('remove', sid), copyLink: copyLinkOf,
});
// Duplicate Section and Remove Section for a Sections list row, one undo step each named as the section's buttons name it; a
// locked section is not removed (section-lock.js), and Remove gives the Undo note.
function listSectionAct(act, sid) {
  const k = model.sections.findIndex((x) => x.id === sid), s = model.sections[k];
  if (!s) return;
  if (act === 'remove' && s.locked) { sayHeld(); return; }
  if (editing) finishTextEdit();
  const before = JSON.stringify(model);
  if (act === 'duplicate') model.sections.splice(k + 1, 0, copySectionIds(JSON.parse(JSON.stringify(s)), model.sections, newId));
  else {
    sectionsRemoved.keep(s, sectionName(s, blockWords)); // Add a Section's Removed list (section-trash.js)
    model.sections.splice(k, 1);
    if (sel?.sid === sid) sel = null;
    if (editSid === sid) editSid = null;
    hoverSid = null;
  }
  renderAll();
  renderSectionPanel();
  commit(before, `${act === 'duplicate' ? 'Duplicate Section' : 'Remove Section'} ${sid}`);
  if (act === 'remove') removedNote.show('Removed a section');
}
// The card's grip drags its section to another place on the page, one undo step; focused, its arrows press Move Up and Move
// Down and the focus comes back to the grip (section-drag.js). A locked section stays (section-lock.js).
bindSectionDrag({
  chrome, stage, frame, sid: chromeSid,
  order: () => model.sections.map((s) => s.id),
  el: sectionEl,
  held: (sid) => { if (!S(sid)?.locked) return false; sayHeld(); return true; },
  move: (from, to) => {
    if (editing) finishTextEdit();
    const before = JSON.stringify(model);
    const [s] = model.sections.splice(from, 1);
    model.sections.splice(to, 0, s);
    renderAll();
    renderSectionPanel();
    commit(before, `Moved section ${s.id}`);
    hoverSid = s.id;
    placeChrome();
    if (keepSectionInView(sectionEl(s.id), frame.contentWindow)) placeChrome();
  },
  key: (act) => { chrome.querySelector(`button[data-sc="${act}"]`)?.click(); chrome.querySelector('.sc-grip')?.focus({ preventScroll: true }); },
});
// Enter in Search adds the first tile, or the one whose whole name is typed, and the arrows move across the tiles (add-block-keys.js).
const pickTile = (type) => addPicked(type, addMenu.dataset.sid, addMenu.dataset.cell?.split(',').map(Number), addMenu.dataset.box?.split(',').map(Number));
addBlockMenuKeys(addMenu, { named: (q) => addTileNames(ADD_TYPES).find((n) => n.toLowerCase() === q), add: pickTile });
// The menu with this view's Phone only or Desktop only switch under Search (phone-only.js).
function addMenuHtml() { return addBlockMenuHtml(ADD_TYPES, '', recentBlocks.list(), addOnly.html(bp), favBlocks(localStorage)); }
function updateAddMenu() { updateAddBlockSearch(addMenu, ADD_TYPES, recentBlocks.list(), favBlocks(localStorage)); }
function closeAddMenu() {
  if (addMenu.hidden) return;
  addMenu.hidden = true;
  addMenu.querySelector('[role="status"]')?.replaceChildren();
}
// A tile's star, or F on it, stars its type (block-favs.js): the menu drawn again with the same Search, that type's tile in
// its own group focused.
bindFavStars(addMenu, localStorage, (name) => {
  updateAddMenu();
  [...addMenu.querySelectorAll('button[data-add]')].filter((b) => b.dataset.add === name).pop()?.focus({ preventScroll: true });
});
addMenu.addEventListener('click', (e) => {
  const only = e.target.closest('[data-am="only"]');
  if (only) { e.preventDefault(); only.setAttribute('aria-checked', String(addOnly.toggle(bp))); return; }
  if (e.target.closest('[data-am="clear"]')) {
    e.preventDefault();
    const input = addMenu.querySelector('input');
    input.value = '';
    updateAddMenu();
    input.focus();
    return;
  }
  const b = e.target.closest('button[data-add]');
  if (b) pickTile(b.dataset.add);
});
// A tile picked, or dropped at a cell (add-block-drag.js): the block added, one undo step.
function addPicked(type, sid, cell, box) {
  const before = JSON.stringify(model), s = S(sid);
  // A box drawn on the phone: the phone stack stays as it was, the new block on the box (draw-add.js).
  const phone = box && bp === 'mobile' ? { rows: s.rows.mobile, areas: s.blocks.map((o) => [o, o.layout.mobile.area]) } : null;
  // Phone only or Desktop only on (phone-only.js): the other layout's blocks and rows stay as they were, the new block hidden there.
  const hide = addOnly.hides(bp), other = hide ? { rows: s.rows[hide], areas: s.blocks.map((o) => [o, o.layout[hide].area]) } : null;
  // A section with no block shown on desktop (empty, or phone only) has nothing to clear. Keep T14's scroll-based landing and recentering.
  const after = bp !== 'desktop' || cell || box || !s.blocks.some((o) => !o.layout.desktop.hidden) ? null : sel?.sid === sid ? [sel.bid, ...(sel.more || [])] : [];
  if (!addBlock(sid, type, after)) { closeAddMenu(); return; }
  recentBlocks.add(type);
  if (phone) { s.rows.mobile = phone.rows; for (const [o, a] of phone.areas) o.layout.mobile.area = a; }
  if (phone && s.phoneAsked && s.phoneFollows) { s.phoneFollows = false; s.phoneStop = 'move'; } // drawn there by hand
  if (other) { s.rows[hide] = other.rows; for (const [o, a] of other.areas) o.layout[hide].area = a; B(sid, sel.bid).layout[hide].hidden = true; }
  // Opened by a Cmd+drag box: the block fills it in this view, a Text's rows grown to its words (draw-add.js).
  if (box) { lay(B(sid, sel.bid)).area = box; landedPast = false; growRows(s); if (bp === 'desktop' && s.phoneFollows) followDesktopEdit(s); }
  // Opened by a double-click on an empty spot, or dropped there: the block at that cell on desktop (dblclick-add.js).
  else if (cell && bp === 'desktop') { placeAtCell(B(sid, sel.bid), S(sid), cell); landedPast = false; }
  delete addMenu.dataset.cell; delete addMenu.dataset.box;
  closeAddMenu();
  renderSectionDom(sid);
  const nb = B(sid, sel.bid);
  if (box && nb.type === 'text') { const a = lay(nb).area; a[2] = Math.max(a[2], a[0] + contentRows(nb, measure(feEl(sid)))); growRows(s); renderSectionDom(sid); }
  frameToLanded(sel.bid, !!after);
  commit(before, `Added ${type} to ${sid}`);
  // Committing can move the new block in the DOM to match phone order, which drops its focus.
  refocusSelected(true);
}
// A tile dragged onto a section lands at the cell where it is let go, on desktop (add-block-drag.js).
const unAddGrid = (sid) => { const fe = S(sid) && sectionEl(sid) && feEl(sid); if (!fe || gesture) return; fe.dataset.gridIsVisible = 'false'; for (const el of fe.querySelectorAll('.fe-grid-row, .fe-grid-num, .fe-grid-guide, .fe-add-ring')) el.remove(); };
bindAddBlockDrag(addMenu, {
  on: () => bp === 'desktop' && !gesture && !document.body.classList.contains('is-preview'),
  frame,
  grid: (sid) => (S(sid) && sectionEl(sid) ? measure(feEl(sid)) : null),
  rows: (sid) => S(sid).rows.desktop,
  size: (type) => ADD_TYPES.find((t) => t[0] === type).slice(1, 3),
  show: (sid) => showGrid(sid, S(sid).rows.desktop),
  ring: (sid, [r, c]) => {
    const fe = feEl(sid);
    fe.querySelector('.fe-add-ring')?.remove();
    Object.assign(layer(fe, 'fe-add-ring', [r, c, r + 1, c + 1], 9999).style, { outline: '2px solid #3b82f6', outlineOffset: '-1px', borderRadius: '3px', pointerEvents: 'none' });
  },
  hide: unAddGrid,
  add: (type, sid, cell) => { if (editing) finishTextEdit(); addPicked(type, sid, cell); },
});
// A double-click on an empty spot of a section's grid, on desktop and not in Preview: Add Block opens at the pointer, and
// the block picked lands at that cell (dblclick-add.js). Escape or a press away closes it, adding nothing.
function openAddAt(e) {
  if (bp !== 'desktop' || gesture || document.body.classList.contains('is-preview')) return;
  const spot = emptySpot(e, (sid) => (S(sid) && sectionEl(sid) ? measure(feEl(sid)) : null));
  if (!spot) return;
  e.preventDefault();
  showAddAt(spot, e.clientX, e.clientY);
}
// A Cmd press on an empty spot of a section's grid, not in Preview: the box drawn from there opens Add Block at the let go,
// and the block picked fills the box, in this view (draw-add.js). False when the press is off the grid.
function drawAdd(e, fe) {
  const grid = (sid) => (S(sid) && sectionEl(sid) ? measure(feEl(sid)) : null), spot = emptySpot(e, grid);
  if (gesture || !spot) return false;
  select(null);
  startDrawAdd(e, { doc, docs: [doc, document], fe, grid: () => grid(spot.sid), show: () => showGrid(spot.sid, S(spot.sid).rows[bp]), hide: () => (gridShown() ? showGrid(spot.sid, S(spot.sid).rows[bp], true) : unAddGrid(spot.sid)),
    open: (area, x, y) => showAddAt({ sid: spot.sid, cell: area.slice(0, 2), box: area }, x, y) });
  return true;
}
function showAddAt(spot, x, y) {
  if (S(spot.sid).locked) { sayHeld(); return; }
  closeFloating();
  addMenu.innerHTML = addMenuHtml();
  addMenu.dataset.sid = spot.sid; addMenu.hidden = false;
  if (spot.cell) addMenu.dataset.cell = spot.cell.join(); else delete addMenu.dataset.cell;
  if (spot.box) addMenu.dataset.box = spot.box.join(); else delete addMenu.dataset.box;
  atPointer(addMenu, x, y);
  addMenu.querySelector('input')?.focus();
  markChromeOpen();
}
// A menu at a point of the page's frame, kept inside the stage.
function atPointer(m, x, y) {
  const fr = frame.getBoundingClientRect(), st = stage.getBoundingClientRect();
  m.style.left = `${Math.max(0, Math.min(fr.left - st.left + x, st.width - m.offsetWidth))}px`;
  m.style.top = `${Math.max(0, Math.min(fr.top - st.top + y, st.height - m.offsetHeight))}px`;
}
// ---------- floating menus: Add Block, Layers, the block context menu ----------
const layersPanel = $('layers-panel');
// Keep Layers inside the stage, with its rows scrolling when the opener leaves less than 500 px below it.
Object.assign(layersPanel.style, { height: 'auto', maxHeight: '500px', bottom: '16px' });
const contextMenu = $('context-menu');
// Site Styles (U12): the top bar button opens the panel and insets the editor; Close and the
// button again close it.
const siteStyles = $('site-styles');
let ssView = null;
let ssSelect = null, ssHelp = false, ssTheme = null, ssThemeList = false, ssTier = 'primary', ssFormKind = 'check', ssFormFont = 'Title', ssFormTheme = null, ssAssign = 0, ssPackTab = 'Sans-serif', ssTierFont = false, ssRowQuery = '', ssRowChanged = false, ssRowLow = false, ssPackQuery = '', ssCopyList = false, ssCopyNote = '';
const pal = { swatch: 'accent', tab: 'Presets', format: 'Hex', list: false, locks: [] }; // Edit Palette's own view state; locks are never saved
let ssSheetBack = null; // the view a Type Sheet line opened: its Back returns to the sheet (ss-type-sheet.js)
let ssStylesNote = ''; // Miscellaneous: what Save styles to a file or Open a styles file last did (styles-file.js)
let fontPop = null; // the open font list: { key, query, watch }
let dot = null; // the open color popover: { row, custom, format, list }, and form: the theme when it is a Forms > Colors row
function themeRows() {
  themeColors = themeColors || readThemeColors();
  const used = new Set(model.sections.map((s) => (s.theme || '').replace(/^theme-/, '') || 'light'));
  return THEMES.map(([name, v]) => ({ name, ...themeColors[v], used: used.has(v) }));
}
function pageButtonTiers() {
  const out = new Set();
  const walk = (b) => { if (b.type === 'button') out.add(b.buttonStyle || 'primary'); (b.children || []).forEach(walk); };
  for (const s of model.sections) (s.blocks || []).forEach(walk);
  return out;
}
function renderSsPanel() {
  customFontFaces(document, model.siteStyles);
  let rows = [];
  if (ssView === 'Colors') rows = themeRows();
  let opts = { select: ssSelect, help: ssHelp, darkPreview, pal, fontRow: fontPop?.key, compare: ssCompare.changed, compareOn: ssCompare.active, changes: ssCompare.changed ? changesHtml(styleChanges(ssCompare.base, model.siteStyles), { held: ssCompare.active, open: ssChangesOpen }) : '', styleQuery: styleSearch.query };
  if (ssView === 'ButtonTier') opts = { ...opts, tier: ssTier, pageTiers: pageButtonTiers() };
  if (ssView === 'ThemeRows') {
    themeColors = themeColors || readThemeColors();
    const hit = THEMES.find(([name]) => name === ssTheme);
    opts = { ...opts, theme: { name: ssTheme, ...(hit ? themeColors[hit[1]] : {}) }, themeList: ssThemeList, themeRows: ssThemeList ? themeRows() : [], themeNames: ssCopyList ? themeRows() : [], copyList: ssCopyList, copyNote: ssCopyNote, rowQuery: ssRowQuery, rowChanged: ssRowChanged, rowLow: ssRowLow };
  }
  if (ssView === 'FormOption') opts = { ...opts, formKind: ssFormKind };
  if (ssView === 'FormFont') opts = { ...opts, formFont: ssFormFont };
  if (ssView === 'AssignRow') opts = { ...opts, assignRow: ssAssign };
  if (ssView === 'FontPacks') { opts = { ...opts, packTab: ssPackTab, packQuery: ssPackQuery }; for (const t of ssPackQuery.trim() ? Object.keys(ALL_FONT_PACKS) : [ssPackTab]) loadPackFonts(t); }
  if (ssView === 'ButtonTier') opts = { ...opts, tierFont: ssTierFont };
  if (ssView === 'Miscellaneous') opts = { ...opts, stylesNote: ssStylesNote };
  if (ssView === 'TypeSheet') { themeColors = themeColors || readThemeColors(); opts = { ...opts, sheet: { canvas: { width: win?.innerWidth, height: win?.innerHeight }, theme: themeColors[(model.sections[0]?.theme || '').replace(/^theme-/, '') || 'light'] } }; }
  if (ssView && ssView === ssSheetBack) opts = { ...opts, backTo: 'TypeSheet' };
  if (ssView === 'FormColors') { const list = themeRows(); opts = { ...opts, themeRows: list, formTheme: ssFormTheme || list.find((t) => t.used)?.name || 'Light 1', colorRow: dot?.form ? dot.row : null }; }
  const top = siteStyles.scrollTop, keep = ssFocusKeep(siteStyles);
  siteStyles.innerHTML = siteStylesHtml(model.siteStyles, ssView, rows, opts);
  ssSheet.decorate(); // under 768 px: the sheet's header, Done in it (ss-sheet.js)
  frameSeeAs(frame, ssView === 'EditPalette' && pal.tab === 'Contrast' ? pal.see : null); // See as draws the page too, only while the tab shows
  siteStyles.scrollTop = top;
  ssRoving(siteStyles); ssFocusBack(siteStyles, keep); // the row or choice that held the focus keeps it (ss-list-keys.js)
  placeTierFont();
  placeThemeChips();
  const cssBox = siteStyles.querySelector('[data-ss-css]');
  if (cssBox) paintCode(cssBox); // Custom CSS: coloured as a CSS Code block is
  const tip = siteStyles.querySelector('.ss-tip');
  if (tip) tip.style.top = `${siteStyles.querySelector('.ss-help').getBoundingClientRect().top - 16}px`;
  if (stylePopKind) siteStyles.querySelector(`[data-ss-pop="${stylePopKind}"]`)?.setAttribute('aria-expanded', 'true');
}
// The Aa chips Edit Color Theme shows on each section (parity/findings/CAP-ARTROWS.json): a press opens that
// theme's rows. They sit over the frame, so the site's own DOM stays as it is.
function placeThemeChips() {
  const host = $('theme-chips'), on = ssView === 'ColorTheme' || ssView === 'ThemeRows';
  host.hidden = !on;
  if (!on) { host.innerHTML = ''; return; }
  const f = frame.getBoundingClientRect(), css = (e) => doc.defaultView.getComputedStyle(e);
  const head = doc.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  host.innerHTML = [...doc.querySelectorAll('.page-section')].map((el) => {
    const r = el.getBoundingClientRect(), v = (el.dataset.sectionTheme || 'light').replace(/^theme-/, '');
    const name = THEMES.find(([, t]) => t === v)?.[0] || 'Light 1', top = Math.max(r.top, head) + 11;
    if (top + 44 < 0 || top > r.bottom || top > f.height) return '';
    let bg = el; while (bg.parentElement && css(bg).backgroundColor === 'rgba(0, 0, 0, 0)') bg = bg.parentElement;
    return `<button type="button" class="theme-chip" data-chip-theme="${name}" aria-label="Edit ${name}" style="top:${f.top + top}px;right:${innerWidth - f.right + 6}px;--chip-bg:${css(bg).backgroundColor};color:${css(el).color}"><span class="theme-chip-aa">Aa</span><span class="theme-chip-n">${name}</span></button>`;
  }).join('');
}
$('theme-chips').addEventListener('click', (e) => {
  const c = e.target.closest('[data-chip-theme]');
  if (!c) return;
  closeStylePopover(); ssTheme = c.dataset.chipTheme; ssView = 'ThemeRows'; ssSelect = null; ssCopyList = false; ssCopyNote = ''; ssRowQuery = ''; ssRowChanged = false; ssRowLow = false; renderSsPanel(); siteStyles.scrollTop = 0;
});
function setSiteStyles(on) {
  if (on) {
    closeFloating(); closeSectionPanel(); ssView = null; if (siteStyles.hidden) { ssCompare.open(); ssChangesOpen = false; }
    if (!packFontsLoaded) { document.head.insertAdjacentHTML('beforeend', packFontLinks()); packFontsLoaded = true; }
    renderSsPanel();
  }
  closeStylePopover();
  closeDotPop();
  closeFontList();
  hideStyleConfirm();
  if (!on) { ssView = null; ssSelect = null; compareEnd(); pal.see = null; frameSeeAs(frame, null); }
  placeThemeChips();
  const was = document.activeElement, side = !ssSheet.sheet, inside = !siteStyles.hidden && (was === document.body || [siteStyles, $('ss-popover'), $('ss-dot-pop'), $('ss-font-list')].some((p) => p.contains(was)));
  siteStyles.hidden = !on;
  document.body.classList.toggle('styles-open', on);
  $('site-styles-toggle').setAttribute('aria-pressed', String(on));
  ssSheet.set(on); // under 768 px a sheet over the canvas, the focus kept in it (ss-sheet.js)
  // From 768 px up the side panel gives the focus back to the Site Styles button when it closes from inside (its Close, or a
  // focus that fell to <body>), as the sheet does with Done (ours, not read on the oracle).
  if (!on && inside && side) $('site-styles-toggle').focus({ preventScroll: true });
  requestAnimationFrame(() => { placeChrome(); placeToolbar?.(); });
}
// Under 768 px: Done, Escape or a press on the scrim closes the sheet; Tab goes round it (ss-sheet.js).
const ssSheet = bindSsSheet({ panel: siteStyles, toggle: $('site-styles-toggle'), scrim: $('ss-scrim'), under: [$('top-bar'), document.querySelector('.work')], pops: [$('ss-popover'), $('ss-dot-pop'), $('ss-font-list')], topBar: $('top-bar'), close: () => setSiteStyles(false) });
// Opened from the keys (a click with no pointer, detail 0) at 768 px and up, the focus goes to the panel's first control, its
// Close, as the sheet's goes to Done; before, it stayed on the button and Tab walked the page and its section chrome (about 25
// stops) to reach the panel. A pointer press leaves the focus where it was.
$('site-styles-toggle').addEventListener('click', (e) => {
  const on = siteStyles.hidden;
  setSiteStyles(on);
  if (on && !e.detail && !ssSheet.sheet) siteStyles.querySelector('[data-ss="close"]')?.focus({ preventScroll: true });
});
// By keys (a click with no pointer, detail 0) the focus stays in Site Styles as it goes in and out of a level (scout 5; before,
// the redraw dropped it on <body> at every level): a level opened puts it on its Back; Back puts it on the control that opened
// the level left, else on the level's own Back, else on Close. ssOpeners: each level's opener, by its data-ss-* attributes.
const ssOpeners = {};
function ssKeyFocus(e, left) {
  if (e.detail) return;
  const from = left && ssOpeners[left] && siteStyles.querySelector(ssOpeners[left]);
  (from || siteStyles.querySelector('[data-ss-back]') || siteStyles.querySelector('[data-ss="close"]'))?.focus();
}
siteStyles.addEventListener('click', (e) => {
  if (e.target.closest('[data-ss="close"]')) { setSiteStyles(false); return; }
  const styleFile = e.target.closest('[data-ss-file]');
  if (styleFile) {
    if (styleFile.dataset.ssFile === 'open') { pickStylesFile(); return; }
    ssStylesNote = `Saved ${saveFile(stylesFile(model), fileName(`${pageTitle()}-styles`, 'json'), 'application/json')}`;
    note(ssStylesNote); renderSsPanel(); return;
  }
  const card = e.target.closest('[data-ss-pop]');
  // A key press (detail 0) puts the focus on the picked tile (ss-pack-keys.js); so does a press or tap in the sheet, where the
  // popover covers its card and the focus left on the card would be hidden under it (scout 11).
  if (card) { openStylePopover(card.dataset.ssPop); if (!e.detail || ssSheet.sheet) focusPackTile(stylePop); return; }
  const tierBtn = e.target.closest('[data-ss-tier]');
  if (tierBtn) {
    ssTier = tierBtn.dataset.ssTier; ssTierFont = false;
    if (tierBtn.getAttribute('role') === 'tab') { ssSelect = null; renderSsPanel(); return; }
  }
  const packTab = e.target.closest('[data-ss-packtab]');
  if (packTab) { ssPackTab = packTab.dataset.ssPacktab; renderSsPanel(); siteStyles.scrollTop = 0; return; }
  if (e.target.closest('[data-ss-tierfont]')) { ssTierFont = !ssTierFont; ssSelect = null; closeFontList(); renderSsPanel(); return; }
  if (tierPress(e) || formPress(e)) return;
  const open = e.target.closest('[data-ss-view]');
  if (open || e.target.closest('[data-ss-back]')) { ssPackQuery = ''; ssThemeList = false; ssCopyList = false; ssCopyNote = ''; ssTierFont = false; closeDotPop(); closeFontList(); pal.list = false; }
  // Edit Color Theme's back goes to Site Styles' Colors, not to the section panel it was opened from (CAP-DIVSHAPES.json).
  if (ssView === 'ColorTheme' && e.target.closest('[data-ss-back]')) { ssView = 'Colors'; ssSelect = null; renderSsPanel(); siteStyles.scrollTop = 0; ssKeyFocus(e, 'ColorTheme'); return; }
  if (e.target.closest('[data-ss-help]')) { ssHelp = !ssHelp; renderSsPanel(); return; }
  if (e.target.closest('[data-ss-theme-list]')) { ssThemeList = !ssThemeList; renderSsPanel(); return; }
  if (e.target.closest('[data-ss-row-changed]')) { ssRowChanged = !ssRowChanged; renderSsPanel(); return; }
  if (e.target.closest('[data-ss-row-low]')) { ssRowLow = !ssRowLow; renderSsPanel(); return; }
  if (e.target.closest('[data-ss-copy-list]')) { ssCopyList = !ssCopyList; ssCopyNote = ''; renderSsPanel(); return; }
  // Copy changes to...: this theme's changed rows onto the picked theme, one undo step.
  const copyTo = e.target.closest('[data-ss-copy-to]');
  if (copyTo) {
    const to = copyTo.dataset.ssCopyTo, n = Object.keys(model.siteStyles?.themeRows?.[ssTheme] || {}).length;
    ssCopyList = false; ssCopyNote = `Copied ${n} ${n === 1 ? 'row' : 'rows'} to ${to}`;
    setSiteStyleKeys('copy theme rows', (st) => copyThemeRows(st, ssTheme, to));
    return;
  }
  const row = e.target.closest('[data-ss-theme]');
  if (row) { closeStylePopover(); ssTheme = row.dataset.ssTheme; ssView = 'ThemeRows'; ssSelect = null; ssThemeList = false; ssCopyList = false; ssCopyNote = ''; ssRowQuery = ''; ssRowChanged = false; ssRowLow = false; renderSsPanel(); siteStyles.scrollTop = 0; return; }
  const rowBtn = e.target.closest('[data-ss-row]');
  if (rowBtn) { openDotPop(Number(rowBtn.dataset.ssRow), rowBtn); return; }
  if (e.target.closest('[data-ss-theme-reset]')) { showStyleConfirm('theme'); return; }
  const sw = e.target.closest('[data-pal-swatch]');
  if (sw) { pal.swatch = sw.dataset.palSwatch; renderSsPanel(); return; }
  const tab = e.target.closest('[data-pal-tab]');
  if (tab) { pal.tab = tab.dataset.palTab; renderSsPanel(); return; }
  const pair = e.target.closest('[data-pal-pair]');
  if (pair) { pal.pair = pair.dataset.palPair; renderSsPanel(); return; }
  const fix = e.target.closest('[data-pal-fix]');
  if (fix) { const [t, b] = fix.dataset.palFix.split('|'), v = palette(), to = fixFor(v[t], v[b]); if (to) setPalette({ [t]: to }, 'fix contrast'); return; }
  const preset = e.target.closest('[data-pal-preset]');
  if (preset) { const p = PALETTE_PRESETS[Number(preset.dataset.palPreset)]; setPalette(Object.fromEntries(['white', 'lightAccent', 'accent', 'darkAccent', 'black'].map((k, i) => [k, rgbToHsl(hexToRgb(p[i]))])), preset.getAttribute('aria-label')); return; }
  // Saved palettes (ours): Save keeps the five as they stand and focuses the new row at the group's top; a saved row sets
  // the palette in one undo step, as a preset does; Remove drops the row only, the page is not changed.
  if (e.target.closest('[data-pal-save]')) { savedPalettes.add(palette()); renderSsPanel(); siteStyles.querySelector('[data-pal-saved="0"]')?.focus(); return; }
  const savedRm = e.target.closest('[data-pal-saved-rm]');
  if (savedRm) {
    const i = Number(savedRm.dataset.palSavedRm);
    savedPalettes.remove(i); renderSsPanel();
    (siteStyles.querySelector(`[data-pal-saved="${i}"]`) || siteStyles.querySelector(`[data-pal-saved="${i - 1}"]`) || siteStyles.querySelector('[data-pal-save]'))?.focus();
    return;
  }
  const saved = e.target.closest('[data-pal-saved]');
  if (saved) { const p = savedPalettes.list()[Number(saved.dataset.palSaved)]; if (p) setPalette(p, 'saved palette'); return; }
  const from = e.target.closest('[data-pal-from]');
  if (from) { setPalette(fromColor(palette().accent, Number(from.dataset.palFrom)), from.getAttribute('aria-label')); return; }
  const harm = e.target.closest('[data-pal-harm]');
  if (harm) { const p = harmonyPalette(palette(), harm.dataset.palHarm); if (p) setPalette(p, harm.dataset.palHarm); return; }
  if (e.target.closest('[data-pal-swap]')) { setPalette(swapEnds(palette()), 'Swap Light and Dark'); return; }
  // Shuffle (ours): a new readable palette each press, one undo step; Shift+press keeps the Accent.
  // A padlock keeps its colour through Shuffle (palette-locks.js); a lock is panel state, so it adds no undo step.
  const lock = e.target.closest('[data-pal-lock]');
  if (lock) { pal.locks = toggleLock(pal.locks, lock.dataset.palLock); renderSsPanel(); return; }
  if (e.target.closest('[data-pal-shuffle]')) { const p = lockedShuffle(palette(), Math.random, e.shiftKey ? [...pal.locks, 'accent'] : pal.locks); if (p) setPalette(p, 'Shuffle palette'); else fail('No readable palette fits the locked colours'); return; }
  const fromImg = e.target.closest('[data-pal-img]');
  if (fromImg) { setPalette(pal.image.rows[Number(fromImg.dataset.palImg)], fromImg.getAttribute('aria-label')); return; }
  // The eyedropper sets the swatch selected at the press, one undo step, as a typed hex does; a cancelled pick changes nothing.
  if (e.target.closest('[data-ceye]')) { const k = pal.swatch; pickScreenColor().then((rgb) => { if (rgb) setPalette({ [k]: rgbToHsl(rgb) }, 'palette color'); }); return; }
  if (colorFormatPress(e, pal)) { renderSsPanel(); return; }
  const fontBtn = e.target.closest('[data-ss-fontrow]');
  if (fontBtn) { const same = fontPop?.key === fontBtn.dataset.ssFontrow; closeFontList(); if (!same) openFontList(fontBtn); return; }
  const sel0 = e.target.closest('[data-ss-select]');
  if (sel0?.dataset.ssFcTheme) {
    const name = sel0.getAttribute('aria-label'), same = dot?.form && dot.row === name;
    closeDotPop();
    if (!same) { openDotPop(name, sel0, sel0.dataset.ssFcTheme); sel0.setAttribute('aria-expanded', 'true'); }
    return;
  }
  if (sel0) { ssSelect = ssSelect === sel0.dataset.ssSelect ? null : sel0.dataset.ssSelect; renderSsPanel(); return; }
  // Spacing presets (ss-spacing-presets.js): Page Width and Site Margin together, one undo step; the tile keeps the focus.
  const spName = e.target.closest('[data-ss-preset]')?.dataset.ssPreset, spPair = spName && presetValues(spName);
  if (spPair) { setSiteStyleKeys(`Spacing ${spName}`, (st) => ({ ...st, space: { ...(st.space || {}), ...spPair } })); siteStyles.querySelector(`[data-ss-preset="${spName}"]`)?.focus(); return; }
  const set0 = e.target.closest('button[data-ss-set]');
  // Headings' Scale (type-scale.js): Heading 3, 2 and 1 from Heading 4 by the ratio, one undo step; None changes nothing.
  if (set0?.dataset.ssSet === 'type.h.scale') { ssSelect = null; const r = scaleRatio(set0.dataset.v), h = model.siteStyles?.type?.h || {}; if (r) setSiteStyleKeys(`Scale ${set0.dataset.v}`, (st) => ({ ...st, type: { ...(st.type || {}), h: { ...h, ...scaled(h.s4 ?? TYPE_DEFAULTS.h.s4, r) } } })); else renderSsPanel(); return; }
  if (set0) { ssSelect = null; setSsValue(set0.dataset.ssSet, set0.dataset.v); return; }
  const pick0 = e.target.closest('button[data-ss-pick]');
  if (pick0 && !pick0.hasAttribute('data-unbuilt')) { applyStylePick(pick0); renderSsPanel(); return; }
  if (open || e.target.closest('[data-ss-back]')) {
    closeStylePopover();
    ssSelect = null; ssHelp = false;
    const back = !open && ssView === ssSheetBack ? 'TypeSheet' : null, left = ssView;
    ssView = open ? open.dataset.ssView : back || (SS_SUB[ssView]?.[0] ?? null);
    ssSheetBack = open?.hasAttribute('data-ss-sheet') ? ssView : null;
    if (open) ssOpeners[ssView] = [...open.attributes].filter((a) => a.name.startsWith('data-ss-')).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
    renderSsPanel();
    siteStyles.scrollTop = 0;
    ssKeyFocus(e, open ? null : left);
    return;
  }
  const step = e.target.closest('[data-ss-base]');
  if (step) { setBaseSize(baseSize(model.siteStyles) + Number(step.dataset.ssBase)); return; }
  // Reset Links (link-styles.js, ours): the theme's link look back, one undo step.
  if (e.target.closest('[data-ss-links-reset]')) { if (model.siteStyles?.links) setSiteStyleKeys('Reset Links', (st) => { delete st.links; return st; }); return; }
  const r = e.target.closest('[data-ss-reset]');
  if (r) showStyleConfirm(r.dataset.ssReset);
});
// Open a styles file: its siteStyles become the site's, one undo step; a refused file leaves them and says why.
const pickStylesFile = stylesFileInput(async (file) => {
  const got = await openStylesFile(file);
  if (got.note) { ssStylesNote = got.note; note(got.note); renderSsPanel(); return; }
  ssStylesNote = `Opened ${file.name}`;
  closeStylePopover(); closeDotPop(); closeFontList();
  setSiteStyleKeys('open styles file', () => JSON.parse(JSON.stringify(got.siteStyles)));
  renderSsPanel();
});
// Edit Palette (parity/findings/CAP-THEMEROWS.json): the selected swatch's color. Each change is one undo
// step and a press on the map or hue moves it; a drag stays one step.
function palette() {
  const v = resolveSiteStyles(model.siteStyles).vars || BASE_VARS;
  return Object.fromEntries(PALETTE_VARS.map((k, i) => [k, v[i]]));
}
function withColors(colors) { model.siteStyles = { ...(model.siteStyles || {}), colors: { ...(model.siteStyles?.colors || {}), ...colors } }; }
function setPalette(colors, label) {
  const before = JSON.stringify(model);
  withColors(colors);
  commit(before, `Site Styles: ${label}`);
  renderAll();
  fitHeader();
}
// The format list and its choice, shared by the palette and the popover's custom view.
function colorFormatPress(e, state) {
  if (e.target.closest('[data-cformat-open]')) { state.list = !state.list; return true; }
  const f = e.target.closest('[data-cformat-pick]');
  if (f) { state.format = f.dataset.cformatPick; state.list = false; return true; }
  return false;
}
// Read the number or hex boxes of a format. A wrong or emptied entry changes nothing, as on the oracle: null, and the caller redraws the old color.
function typedColor(input) {
  const boxes = [...input.closest('.ss-hex').querySelectorAll('input[data-cformat]')].map((b) => b.value);
  const fmt = input.dataset.cformat;
  if (fmt === 'Hex') return colorFromText(boxes[0]);
  const n = boxes.map((b) => parseFloat(b));
  if (n.some((v) => !Number.isFinite(v))) return null;
  if (fmt === 'RGB') return n.map(clampByte);
  const clamp = (v, hi) => Math.min(hi, Math.max(0, v));
  return hueToRgb(clamp(n[0], 360), clamp(n[1], 100), clamp(n[2], 100));
}
// A press and drag on a map or track: changes apply as it moves and undo as one step.
function colorDrag(e, apply) {
  e.preventDefault();
  const before = JSON.stringify(model), r = e.target.closest('[data-cmap],[data-chue],[data-calpha]').getBoundingClientRect();
  const run = (ev) => { apply(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)), ev.clientX - r.left, r); applySiteStyles(); };
  const up = (ev) => {
    window.removeEventListener('pointermove', run); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('keydown', esc, true);
    // A cancelled drag, or Escape mid-drag, puts the color back, with no undo step.
    if (ev.type !== 'pointerup') model = JSON.parse(before); else commit(before, 'Site Styles: color');
    renderAll(); fitHeader();
  };
  // Window capture runs before the popup's own document Escape, so the key ends the drag and goes no further.
  const esc = (ev) => { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); up(ev); };
  window.addEventListener('pointermove', run);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  window.addEventListener('keydown', esc, true);
  run(e);
}
function mapOrHue(kind, x, y, rgb, set) {
  if (kind === 'map') { const [h] = rgbToHsv(rgb); set(hsvToRgb(h, x, 1 - y)); return; }
  const [, s, l] = rgbToHslParts(rgb); set(hueToRgb(x * 360, s, l));
}
siteStyles.addEventListener('pointerdown', (e) => {
  const kind = e.target.closest('[data-cmap]') ? 'map' : e.target.closest('[data-chue]') ? 'hue' : null;
  if (!kind || ssView !== 'EditPalette') return;
  const key = pal.swatch;
  colorDrag(e, (x, y) => mapOrHue(kind, x, y, hslToRgb(palette()[key]), (rgb) => withColors({ [key]: rgbToHsl(rgb) })));
});
// The keys on a focused map, hue or opacity handle (J14; ours, not read on the oracle): the map's Left and Right move
// saturation and Up and Down brightness by 1 percent, a track's arrows move it 1 step, 10 with Shift, Home and End to its
// ends. Each press is one undo step, and the focus stays on the handle through the redraw.
const COLOR_KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const HANDLE_OF = { map: '[data-cmap] .ss-handle', hue: '[data-chue] .ss-handle', alpha: '[data-calpha] .ss-handle' };
function colorKey(e, rgb, hue, a) {
  const h = e.target.closest?.('.ss-handle[role="slider"]');
  const kind = h && (h.closest('[data-cmap]') ? 'map' : h.closest('[data-chue]') ? 'hue' : h.closest('[data-calpha]') ? 'alpha' : null);
  if (!kind || e.metaKey || e.ctrlKey || e.altKey) return null;
  const n = e.shiftKey ? 10 : 1, [dx, dy] = COLOR_KEYS[e.key] || [0, 0], c = (x, hi) => Math.min(hi, Math.max(0, x));
  if (kind === 'map') {
    if (!dx && !dy) return null;
    const [hh, s, v] = rgbToHsv(rgb);
    return { kind, rgb: hsvToRgb(hh, c(s + (dx * n) / 100, 1), c(v + (dy * n) / 100, 1)) };
  }
  const hi = kind === 'hue' ? 360 : 100, now = kind === 'hue' ? hue : Math.round(a * 100);
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? hi : dx || dy ? c(now + (dx || dy) * n, hi) : null;
  if (to === null) return null;
  return kind === 'hue' ? { kind, hue: Number(to.toFixed(2)) } : { kind, a: to / 100 };
}
const refocusHandle = (root, kind) => root.querySelector(HANDLE_OF[kind])?.focus({ preventScroll: true });
siteStyles.addEventListener('keydown', (e) => {
  if (ssView !== 'EditPalette') return;
  const key = pal.swatch, now = palette()[key], [h, s, l] = now.split(',').map(parseFloat);
  const out = colorKey(e, hslToRgb(now), h, 1);
  if (!out) return;
  e.preventDefault(); e.stopPropagation();
  // The hue steps in the hsl value itself, so a press moves it the whole step and no byte rounding eats it.
  setPalette({ [key]: out.kind === 'hue' ? `${out.hue},${s}%,${l}%` : rgbToHsl(out.rgb) }, 'color');
  refocusHandle(siteStyles, out.kind);
});
// A list row opens from the keys with the focus on its current option; the segmented choices pick by the arrows (ss-list-keys.js).
siteStyles.addEventListener('click', (e) => { if (!e.target.closest?.('[data-ss-dark-preview]')) return; darkPreview = !darkPreview; syncDark(); renderSsPanel(); }); // Colors: Dark preview
bindPaletteCopy(siteStyles); // Edit Palette's Copy menu (palette-copy.js)
bindSsListKeys(siteStyles, { close: () => { ssSelect = null; renderSsPanel(); } }); bindStyleSearch(siteStyles, renderSsPanel); // Search styles (ss-search.js)
// A value box's arrows step it by its slider's step, one undo step a press; the redraw gives the focus back to the box.
siteStyles.addEventListener('keydown', (e) => { const k = slideKey(e); if (!k) return; e.preventDefault(); e.stopPropagation(); if (k.to !== k.now) setSsValue(k.path, k.to); siteStyles.querySelector(`.ss-slide > input[type="text"][data-ss-set="${k.path}"]`)?.focus(); });
bindSpacingGuide(siteStyles, () => doc); // Page Width and Site Margin draw the content's edges on the canvas (ss-spacing-guide.js)
bindAnimPreview(siteStyles); // pointing at an Animations style plays it on the view's sample card (ss-anim-preview.js)
// The font list (U12, CAP-U12FONTLIST.json). It lives outside the panel, so a pick's redraw keeps its place.
const fontList = $('ss-font-list');
function closeFontList() {
  if (!fontPop) return;
  fontPop.watch?.disconnect();
  siteStyles.querySelector(`[data-ss-fontrow="${fontPop.key}"]`)?.setAttribute('aria-expanded', 'false');
  fontPop = null; fontList.hidden = true; fontList.innerHTML = '';
}
function prepareFontRows(host) {
  for (const row of host.querySelectorAll('[data-ss-custom]')) {
    const pick = row.dataset.ssFont;
    if (!pick.startsWith('"')) continue;
    // The row value includes the CSS quotes. Its label and sample use the uploaded face's name.
    const { name, css } = siteFontFamily(pick, model.siteStyles);
    row.style.fontFamily = css;
    row.setAttribute('aria-label', name);
    row.firstElementChild.textContent = name;
    row.nextElementSibling.setAttribute('aria-label', `Remove ${name}`);
  }
  fontRowFocus(host);
  fontPop.watch = watchFontRows(host);
}
function fontRowsNow() {
  const host = fontList.querySelector('.ss-fl-scroll'), top = host.scrollTop;
  fontPop.watch?.disconnect();
  host.innerHTML = fontRowsHtml(fontPickerStyles(model.siteStyles, fontPop.key), fontPop.key, fontPop.query);
  host.scrollTop = top;
  prepareFontRows(host);
}
// The tiles of a Font Packs tab draw in their own fonts: those load when the tab first opens, a name at a time, so the panel still works offline.
const packFontsDone = new Set();
function loadPackFonts(tab) {
  if (packFontsDone.has(tab)) return;
  packFontsDone.add(tab);
  const seen = new Map(ALL_FONT_PACKS[tab].flatMap((f) => [[`${f.h}|${f.hw}`, [f.h, f.hw]], [`${f.p}|${f.pw}`, [f.p, f.pw]]]));
  document.head.insertAdjacentHTML('beforeend', [...seen.values()].map(([n, w]) => fontLink(n, w)).join(''));
}
function placeTierFont() {
  const pop = siteStyles.querySelector('.ss-tf-pop');
  if (pop) pop.style.top = `${siteStyles.querySelector('.ss-tier-font').getBoundingClientRect().bottom}px`;
}
function closeTierFont() { if (!ssTierFont) return; ssTierFont = false; ssSelect = null; renderSsPanel(); }
// Escape closes it, with any list open in it (read). A press elsewhere closing it is inferred.
document.addEventListener('keydown', (e) => { if (ssTierFont && !fontPop && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTierFont(); } }, true);
document.addEventListener('pointerdown', (e) => { if (ssTierFont && !e.target.closest?.('.ss-tf-pop,[data-ss-tierfont],#ss-font-list')) closeTierFont(); }, true);
function openFontList(btn) {
  fontPop = { key: btn.dataset.ssFontrow, query: '' };
  btn.setAttribute('aria-expanded', 'true');
  fontList.innerHTML = fontListHtml(fontPickerStyles(model.siteStyles, fontPop.key), fontPop.key);
  fontList.style.top = `${fontListTop(btn.getBoundingClientRect().bottom, innerHeight)}px`;
  fontList.hidden = false;
  ssSheet.fit(fontList);
  prepareFontRows(fontList.querySelector('.ss-fl-scroll'));
}
// Upload (ours): a font file becomes a custom font the rows can pick, one undo step; Remove takes it out, one undo step, and the
// rows that used it go back to the pack's font.
const fontRefuse = (text) => { const n = fontList.querySelector('.ss-fl-refuse'); if (n) n.textContent = text; };
fontList.addEventListener('change', (e) => {
  const input = e.target.closest('.ss-fl-file'), file = input?.files?.[0];
  if (!file || !fontPop) return;
  input.value = '';
  const no = fontFileRefusal(file.name, file.size);
  fontRefuse(no);
  if (no) return;
  const name = fontFileName(file.name), read = new FileReader();
  read.onload = () => {
    if (!fontPop) return;
    setSiteStyleKeys(`upload font ${name}`, (st) => addCustomFont(st, name, String(read.result)));
    fontRowsNow();
  };
  read.onerror = () => fontRefuse(`${file.name} could not be read`);
  read.readAsDataURL(file);
});
fontList.addEventListener('click', (e) => {
  if (e.target.closest('.ss-fl-up')) { fontList.querySelector('.ss-fl-file')?.click(); return; }
  const gone = e.target.closest('[data-ss-font-remove]')?.dataset.ssFontRemove;
  if (gone) {
    const { name } = siteFontFamily(gone, model.siteStyles);
    setSiteStyleKeys(`remove font ${name}`, (st) => removeCustomFont(st, gone));
    fontRowsNow();
    return;
  }
  const pick = e.target.closest('[data-ss-font]');
  if (!pick) return;
  const key = fontPop.key, f = pick.dataset.ssFont, rows = () => [...fontList.querySelectorAll('.ss-fl-row')];
  // A pick from a focused row keeps the focus on that font's row nearest where it was, through the redraw.
  const at = document.activeElement === pick ? rows().indexOf(pick) : -1;
  // Quoted uploads belong to Custom and would request a web font from Recent after removal.
  if (!pick.hasAttribute('data-ss-custom') || !f.startsWith('"')) recentFonts.add(f);
  setSiteStyleKeys(`${key} font ${f}`, (st) => { st.type = { ...(st.type || {}), [key]: { ...(st.type?.[key] || {}), family: f } }; return st; });
  fontRowsNow();
  if (at < 0) return;
  const near = rows().map((r, i) => [r, Math.abs(i - at)]).filter(([r]) => r.dataset.ssFont === f).sort((a, b) => a[1] - b[1])[0];
  if (near) fontRowFocus(fontList.querySelector('.ss-fl-scroll'), near[0]);
});
fontList.addEventListener('keydown', (e) => { if (fontPop && fontListKey(e, fontList)) e.stopPropagation(); });
fontList.addEventListener('input', (e) => { if (e.target.matches('input')) { fontPop.query = e.target.value; fontRowsNow(); fontList.querySelector('.ss-fl-scroll').scrollTop = 0; } });
document.addEventListener('pointerdown', (e) => { if (fontPop && !fontList.contains(e.target) && !e.target.closest?.('[data-ss-fontrow]')) closeFontList(); }, true);
document.addEventListener('keydown', (e) => { if (fontPop && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); popBack({ active: document.activeElement, pop: fontList, opener: siteStyles.querySelector(`[data-ss-fontrow="${fontPop.key}"]`), body: document.body }); closeFontList(); } }, true);
// A row's color popover (U12): five palette circles, Custom color, the opacity track. Centered on its row.
const dotPop = $('ss-dot-pop');
function closeDotPop() {
  if (dot?.form) siteStyles.querySelector(`[data-ss-select="form-color-${dot.row}"]`)?.setAttribute('aria-expanded', 'false');
  dot = null; dotPop.hidden = true; dotPop.innerHTML = '';
}
function rowNow(i) {
  const st = model.siteStyles;
  return dot?.form ? formColor(st, dot.form, i) : rowValue(st, resolveSiteStyles(st).picked, ssTheme, i);
}
function setRow(i, value) {
  const st = model.siteStyles || {};
  if (dot?.form) {
    const colors = st.forms?.colors || {};
    model.siteStyles = { ...st, forms: { ...(st.forms || {}), colors: { ...colors, [dot.form]: { ...(colors[dot.form] || {}), [i]: value } } } };
    return;
  }
  model.siteStyles = { ...st, themeRows: { ...(st.themeRows || {}), [ssTheme]: { ...(st.themeRows?.[ssTheme] || {}), [i]: value } } };
}
// Reset row (ours): a theme row with its own value goes back to the table's role and opacity, one undo step.
const rowChanged = (i) => !dot?.form && !!model.siteStyles?.themeRows?.[ssTheme]?.[i];
function clearRow(i) {
  const st = model.siteStyles || {}, rows = { ...(st.themeRows || {}) }, own = { ...(rows[ssTheme] || {}) };
  delete own[i];
  if (Object.keys(own).length) rows[ssTheme] = own; else delete rows[ssTheme];
  const next = { ...st, themeRows: rows };
  if (!Object.keys(rows).length) delete next.themeRows;
  model.siteStyles = next;
}
function renderDotPop() {
  if (!dot) return;
  // Reset row is the small popover's only: the Custom color view keeps the oracle's 430 (CAP-THEMEROWS.json custom).
  const changed = !dot.custom && rowChanged(dot.row);
  dotPop.innerHTML = dotPopHtml(rowNow(dot.row), dot, palette(), changed);
  dotPop.classList.toggle('is-custom', dot.custom);
  dotPop.classList.toggle('has-reset', changed);
  dotPop.style.height = `${dotPopHeight(dot.custom, changed)}px`;
  dotPop.style.top = `${dotPopTop(dot.center, dot.custom, innerHeight, changed)}px`;
  dotPop.hidden = false;
  ssSheet.fit(dotPop);
}
function openDotPop(i, rowEl, form = null) {
  const r = rowEl.getBoundingClientRect();
  dot = { row: i, form, custom: false, format: 'RGB', list: false, center: r.top + r.height / 2 };
  // The popup is named for the row that opened it, so a screen reader does not announce an unnamed dialog.
  dotPop.setAttribute('aria-label', `${rowEl.getAttribute('aria-label') || 'Row'} color`);
  renderDotPop();
}
function changeRow(label, change) {
  const before = JSON.stringify(model);
  change();
  commit(before, `Site Styles: ${label}`);
  renderAll();
}
dotPop.addEventListener('click', (e) => {
  if (e.target.closest('[data-dot-reset]')) { if (rowChanged(dot.row)) { dot.custom = false; changeRow('reset row', () => clearRow(dot.row)); } return; }
  const role = e.target.closest('input[data-dot-role]');
  if (role) { const v = rowNow(dot.row); changeRow('row color', () => setRow(dot.row, { role: role.dataset.dotRole, a: v.a ?? 1 })); return; }
  if (e.target.closest('[data-dot-custom]')) {
    if (!dot.custom) { const v = rowNow(dot.row); dot.custom = true; changeRow('row color', () => setRow(dot.row, { rgb: v.rgb || hslToRgb(palette()[v.role]), a: v.a ?? 1 })); renderDotPop(); }
    return;
  }
  if (e.target.closest('[data-ceye]')) {
    // The row the popover was open on at the press; a pick that ends after it closed changes nothing.
    const d0 = dot;
    pickScreenColor().then((rgb) => { if (!rgb || dot !== d0) return; const v = rowNow(d0.row); changeRow('row color', () => setRow(d0.row, { rgb, a: v.a ?? 1 })); });
    return;
  }
  if (colorFormatPress(e, dot)) renderDotPop();
});
dotPop.addEventListener('pointerdown', (e) => {
  const kind = e.target.closest('[data-cmap]') ? 'map' : e.target.closest('[data-chue]') ? 'hue' : e.target.closest('[data-calpha]') ? 'alpha' : null;
  if (!kind) return;
  const i = dot.row;
  colorDrag(e, (x, y, px, r) => {
    const v = rowNow(i), rgb = v.rgb || hslToRgb(palette()[v.role]);
    if (kind === 'alpha') { setRow(i, { ...v, a: Math.round(100 * Math.min(1, Math.max(0, (px - 11) / (r.width - 22)))) / 100 }); return; }
    mapOrHue(kind, x, y, rgb, (out) => setRow(i, { rgb: out, a: v.a ?? 1 }));
  });
});
dotPop.addEventListener('keydown', (e) => {
  if (!dot) return;
  const i = dot.row, v = rowNow(i), rgb = v.rgb || hslToRgb(palette()[v.role]), [h, s, l] = rgbToHslParts(rgb);
  const out = colorKey(e, rgb, h, v.a ?? 1);
  if (!out) return;
  e.preventDefault(); e.stopPropagation();
  if (out.kind === 'alpha') changeRow('row opacity', () => setRow(i, { ...v, a: out.a }));
  else changeRow('row color', () => setRow(i, { rgb: out.rgb || hueToRgb(out.hue, s, l), a: v.a ?? 1 }));
  refocusHandle(dotPop, out.kind);
});
dotPop.addEventListener('change', (e) => {
  const v = rowNow(dot.row);
  if (e.target.matches('[data-calpha-in]')) {
    const held = document.activeElement === e.target, a = parseFloat(e.target.value), to = Math.min(100, Math.max(0, a));
    if (Number.isFinite(a)) changeRow('row opacity', () => setRow(dot.row, { ...v, a: to / 100 }));
    renderDotPop(); // drawn again even with no change, so 150 typed on 100% shows 100%
    alphaSay(held, !Number.isFinite(a) ? (box) => `Alpha takes a number from 0% to 100%; it stays ${box.value}.` : to !== a ? (box) => `Alpha is at ${a > 100 ? 'most' : 'least'} ${to}%; set to ${box.value}.` : null);
    return;
  }
  if (!e.target.matches('[data-cformat]')) return;
  const rgb = typedColor(e.target);
  if (rgb) changeRow('row color', () => setRow(dot.row, { rgb, a: v.a ?? 1 })); else renderDotPop();
});
// The Alpha box's refusal or hold (ours, scout 16): the focus stays in the box, and a role=alert line under the format row,
// tied by aria-describedby, says why, as Edit Palette's boxes do. The pop-up places its parts at fixed tops, so the line is
// placed under the last row and the pop-up grows by its height: no other part moves. The next drawing takes it away.
function alphaSay(held, words) {
  const box = dotPop.querySelector('[data-calpha-in]');
  if (!box) return;
  if (held && document.activeElement !== box) caretAtEnd(box);
  if (!words) return;
  sayUnder(box, words(box));
  const h = dotPopHeight(dot.custom, false) + (dotPop.querySelector(':scope > .typed-say')?.offsetHeight || 0);
  dotPop.style.height = `${h}px`;
  dotPop.style.top = `${Math.max(8, Math.min(parseFloat(dotPop.style.top), innerHeight - h - 8))}px`;
  ssSheet.fit(dotPop);
}
document.addEventListener('pointerdown', (e) => { if (dot && !dotPop.contains(e.target) && !e.target.closest?.('[data-ss-row],[data-ss-fc-theme]')) closeDotPop(); }, true);
document.addEventListener('keydown', (e) => { if (dot && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); popBack({ active: document.activeElement, pop: dotPop, opener: siteStyles.querySelector(dot.form ? `[data-ss-select="form-color-${dot.row}"]` : `[data-ss-row="${dot.row}"]`), body: document.body }); closeDotPop(); } }, true);
// Only while Site Styles is open: a list left open there must not take Escape from the rest of the editor.
document.addEventListener('keydown', (e) => { if (!siteStyles.hidden && (ssSelect === 'tier-shape' || ssSelect?.startsWith('form-')) && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ssSelect = null; renderSsPanel(); } }, true);
// Custom CSS (custom-css.js): the canvas follows the box a short pause after typing, without the panel being drawn again
// under the caret; the whole edit is one undo step when the box lets go of the focus. Over 100 KB is refused with a note.
let cssBefore = null, cssTimer = 0, cssLive = false;
const applyCustomCss = () => { clearTimeout(cssTimer); cssLive = true; try { applySiteStyles(); } finally { cssLive = false; } };
function typeCustomCss(box) {
  paintCode(box);
  const text = fullOf(box), noteEl = siteStyles.querySelector('.ss-css-note');
  if (cssTooBig(text)) { if (noteEl) noteEl.textContent = 'Custom CSS is over 100 KB; it was not applied.'; return; }
  if (noteEl) noteEl.textContent = '';
  cssBefore ??= JSON.stringify(model);
  const st = { ...(model.siteStyles || {}), css: text };
  if (!text) delete st.css;
  model.siteStyles = st;
  clearTimeout(cssTimer); cssTimer = setTimeout(applyCustomCss, 300);
}
wireCssLint(siteStyles); // the box's problem list under it, a short pause after typing (css-lint.js)
bindCssPick(siteStyles, frame, () => model); // Pick a block: a press on the canvas writes its selector at the caret (css-pick.js)
bindCodeExpand(siteStyles, { lang: 'css', paint: paintCode }); // Expand: the box in the Code Editor view, typing there writes here (code-expand.js)
siteStyles.addEventListener('focusout', (e) => {
  if (!e.target.matches?.('[data-ss-css]')) return;
  applyCustomCss();
  const before = cssBefore; cssBefore = null;
  if (before) commit(before, 'Site Styles: Custom CSS');
});
siteStyles.addEventListener('input', (e) => {
  if (e.target.matches('[data-ss-css]')) { typeCustomCss(e.target); return; }
  // Edit Color Theme's row search: the panel redraws with the rows that match and the box keeps the caret.
  if (e.target.matches('.ss-rf-q')) {
    const at = e.target.selectionStart;
    ssRowQuery = e.target.value; renderSsPanel();
    const q = siteStyles.querySelector('.ss-rf-q'); q.focus(); q.setSelectionRange(at, at);
    return;
  }
  // All Font Packs' search: the packs of all three tabs that match, or the tabs again on the one last open once it's empty.
  if (e.target.matches('.ss-pf-q')) {
    const at = e.target.selectionStart;
    ssPackQuery = e.target.value; renderSsPanel();
    const q = siteStyles.querySelector('.ss-pf-q'); q.focus(); q.setSelectionRange(at, at);
    return;
  }
  if (!e.target.matches('.ss-slide input[type="range"]')) return;
  const r = e.target;
  r.parentElement.querySelector('input[type="text"]').value = r.value + (r.dataset.unit || '');
  r.style.setProperty('--p', `${(100 * (r.value - r.min)) / (r.max - r.min)}%`);
});
// A button type's Shape list (parity/findings/CAP-BUTTONROWS.json): it stays open, and each press is one undo step.
function setTier(label, change) {
  setSiteStyleKeys(`${TIER_NAMES[ssTier]} button ${label}`, (st) => { st.buttons = { ...(st.buttons || {}), [ssTier]: { ...(st.buttons?.[ssTier] || {}), ...change } }; return st; });
}
function setForms(label, change) {
  setSiteStyleKeys(`Forms ${label}`, (st) => { st.forms = { ...(st.forms || {}), ...change }; return st; });
}
// The Forms view's rows (parity/findings/CAP-FORMROWS.json). Field Shape's list stays open, as Shape's does.
function setFormKind(label, change) {
  setSiteStyleKeys(`${FORM_KINDS[ssFormKind]} ${label}`, (st) => { st.forms = { ...(st.forms || {}), [ssFormKind]: { ...(st.forms?.[ssFormKind] || {}), ...change } }; return st; });
}
// Selection Options (parity/findings/CAP-FORMSUBS.json): the same shape list and steps, one set per kind.
function formOptionPress(e) {
  const o = formOption(model.siteStyles, ssFormKind);
  const shape = e.target.closest('[data-ss-oshape]');
  if (shape) { const n = shape.dataset.ssOshape; setFormKind(n, n === 'Custom' ? { shape: n, multi: false, radii: Array(4).fill(OPTION_RADIUS) } : { shape: n }); return true; }
  const radii = e.target.closest('[data-ss-oradii]');
  if (radii) { setFormKind('corners', { multi: radii.dataset.ssOradii === 'multi' }); return true; }
  if (e.target.closest('[data-ss-ofill]')) { setFormKind('fill', { fill: !o.fill }); return true; }
  const thick = e.target.closest('[data-ss-othick]');
  if (thick) {
    const n = Math.max(1, o.thick + Number(thick.dataset.ssOthick));
    if (n !== o.thick) setFormKind('border thickness', { thick: n }); else renderSsPanel();
    return true;
  }
  return false;
}
// Colors: the theme picker changes only which theme the rows show. A row opens the color popover (openDotPop).
function formColorPress(e) {
  const pick = e.target.closest('[data-ss-ftheme]');
  if (pick) { ssFormTheme = pick.dataset.ssFtheme; ssSelect = null; renderSsPanel(); return true; }
  return false;
}
function formPress(e) {
  if (formOptionPress(e) || formColorPress(e)) return true;
  const kind = e.target.closest('[data-ss-fkind]');
  if (kind) ssFormKind = kind.dataset.ssFkind;
  const font = e.target.closest('[data-ss-ffont]');
  if (font) ssFormFont = font.dataset.ssFfont;
  const assign = e.target.closest('[data-ss-assign]');
  if (assign) ssAssign = Number(assign.dataset.ssAssign);
  const f = formValues(model.siteStyles);
  const shape = e.target.closest('[data-ss-fshape]');
  if (shape) { const n = shape.dataset.ssFshape; const r = FORM_CUSTOM_RADIUS; setForms(n, n === 'Custom' ? { shape: n, multi: false, radii: [r, r, r, r] } : { shape: n }); return true; }
  const radii = e.target.closest('[data-ss-fradii]');
  if (radii) { setForms('corners', { multi: radii.dataset.ssFradii === 'multi' }); return true; }
  if (e.target.closest('[data-ss-ffill]')) { setForms('fill', { fill: !f.fill }); return true; }
  const border = e.target.closest('[data-ss-fborder]');
  if (border) { setForms('border', { border: border.dataset.ssFborder === '1' }); return true; }
  const thick = e.target.closest('[data-ss-fthick]');
  if (thick) {
    const n = Math.max(1, f.thick + Number(thick.dataset.ssFthick));
    if (n !== f.thick) setForms('border thickness', { thick: n }); else renderSsPanel();
    return true;
  }
  return false;
}
function tierPress(e) {
  const fill = e.target.closest('[data-ss-fill]');
  if (fill) { setTier('fill', { fill: fill.dataset.ssFill === '1' }); return true; }
  const shape = e.target.closest('[data-ss-shape]');
  if (shape) {
    const n = shape.dataset.ssShape;
    setTier(n, n === 'Custom' ? { shape: n, multi: false, radii: [CUSTOM_RADIUS, CUSTOM_RADIUS, CUSTOM_RADIUS, CUSTOM_RADIUS] } : { shape: n });
    return true;
  }
  const radii = e.target.closest('[data-ss-radii]');
  if (radii) { setTier('corners', { multi: radii.dataset.ssRadii === 'multi' }); return true; }
  return false;
}
// A row of Headings, Paragraphs, Spacing or Animations: one value in the site's styles, one undo step.
function setSsValue(path, raw) {
  const [a, b, c] = path.split('.');
  setSiteStyleKeys(`${path} ${raw}`, (st) => {
    const num = (v) => (typeof v === 'string' && /^-?[0-9.]/.test(v) ? parseFloat(v) : v);
    if (c) { st[a] = { ...(st[a] || {}), [b]: { ...(st[a]?.[b] || {}), [c]: num(raw) } }; return st; }
    st[a] = { ...(st[a] || {}), [b]: a === 'anim' ? raw : num(raw) };
    return st;
  });
}
// From Image: the picture is read on a canvas, at most 276 by 157 as the drop area shows it, and its pixels give the rows.
async function paletteImage(file) {
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) { fail('That picture is over 20 MB'); updateUi(); return; }
  const bmp = file.type.startsWith('image/') ? await createImageBitmap(file).catch(() => null) : null;
  if (!bmp) { fail('That file is not a picture'); updateUi(); return; }
  const k = Math.min(1, 276 / bmp.width, 157 / bmp.height), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext('2d');
  g.drawImage(bmp, 0, 0, c.width, c.height);
  pal.image = { src: c.toDataURL('image/png'), rows: palettesFromPixels(g.getImageData(0, 0, c.width, c.height).data) };
  renderSsPanel();
}
siteStyles.addEventListener('dragover', (e) => { const d = e.target.closest('[data-pal-drop]'); if (d) { e.preventDefault(); d.classList.add('is-over'); } });
siteStyles.addEventListener('dragleave', (e) => e.target.closest('[data-pal-drop]')?.classList.remove('is-over'));
siteStyles.addEventListener('drop', (e) => { if (!e.target.closest('[data-pal-drop]')) return; e.preventDefault(); paletteImage(e.dataTransfer.files[0]); });
// Paste a palette (ours): two to five colours pasted into Edit Palette's Hex box set the palette as one undo step;
// a single colour pastes into the box as before.
siteStyles.addEventListener('paste', (e) => {
  if (!e.target.matches('input[data-cformat="Hex"]')) return;
  const colors = paletteFromText(e.clipboardData?.getData('text') || '');
  if (!colors) return;
  e.preventDefault();
  setPalette(colors, 'paste palette');
});
// A refused colour or thickness box (ours, scout 15): the panel is drawn again with the value kept, and a role=alert line
// under the box says what it takes and what it stays, as the range boxes do (sayUnder). held: the box had the focus.
function refusedBox(q, words, held) {
  renderSsPanel();
  const box = siteStyles.querySelector(q);
  if (!box) return;
  if (held && document.activeElement !== box && (document.activeElement === document.body || !document.activeElement?.isConnected)) caretAtEnd(box);
  sayUnder(box, words(box));
}
const keptColor = (box) => [...box.closest('.ss-hex').querySelectorAll('input[data-cformat]')].map((b) => b.value).join(', ');
function colorTakes(box) {
  const fmt = box.dataset.cformat;
  if (fmt === 'Hex') return `Hex takes # and three or six digits, such as #1A2B3C, or a color name; it stays ${box.value}.`;
  if (fmt === 'RGB') return `Red, Green and Blue each take a number from 0 to 255; they stay ${keptColor(box)}.`;
  return `Hue takes a number from 0 to 360, Saturation and Lightness from 0 to 100; they stay ${keptColor(box)}.`;
}
const thickTakes = (box) => `Border Thickness takes a whole number of 1 px or more; it stays ${box.value}.`;
siteStyles.addEventListener('change', (e) => {
  if (e.target.matches('[data-pal-see]')) { pal.see = e.target.value; renderSsPanel(); return; }
  if (e.target.matches('[data-pal-image]')) { paletteImage(e.target.files[0]); e.target.value = ''; return; }
  if (e.target.matches('[data-cformat]')) {
    const rgb = typedColor(e.target);
    if (rgb) setPalette({ [pal.swatch]: rgbToHsl(rgb) }, 'palette color');
    else refusedBox(`input[data-cformat][aria-label="${e.target.getAttribute('aria-label')}"]`, colorTakes, document.activeElement === e.target);
    return;
  }
  if (e.target.matches('[data-ss-othickin]')) {
    const n = parseInt(e.target.value, 10);
    if (Number.isFinite(n) && n >= 1) setFormKind('border thickness', { thick: n }); else refusedBox('[data-ss-othickin]', thickTakes, document.activeElement === e.target);
    return;
  }
  if (e.target.matches('[data-ss-oradius]')) {
    const n = parseFloat(e.target.value), o = formOption(model.siteStyles, ssFormKind), i = Number(e.target.dataset.ssOradius);
    if (!Number.isFinite(n) || n < 0) { renderSsPanel(); return; }
    setFormKind('corner', { radii: o.multi ? o.radii.map((r, k) => (k === i ? n : r)) : o.radii.map(() => n) });
    return;
  }
  if (e.target.matches('[data-ss-fthickin]')) {
    const n = parseInt(e.target.value, 10);
    if (Number.isFinite(n) && n >= 1) setForms('border thickness', { thick: n }); else refusedBox('[data-ss-fthickin]', thickTakes, document.activeElement === e.target);
    return;
  }
  if (e.target.matches('[data-ss-fradius]')) {
    const n = parseFloat(e.target.value), f = formValues(model.siteStyles), i = Number(e.target.dataset.ssFradius);
    if (!Number.isFinite(n) || n < 0) { renderSsPanel(); return; }
    setForms('corner', { radii: f.multi ? f.radii.map((r, k) => (k === i ? n : r)) : f.radii.map(() => n) });
    return;
  }
  if (e.target.matches('[data-ss-radius]')) {
    const n = parseFloat(e.target.value), v = tierValues(model.siteStyles, resolveSiteStyles(model.siteStyles).button, ssTier), i = Number(e.target.dataset.ssRadius);
    if (!Number.isFinite(n) || n < 0) { renderSsPanel(); return; }
    setTier('corner', { radii: v.multi ? v.radii.map((r, k) => (k === i ? n : r)) : v.radii.map(() => n) });
    return;
  }
  const set1 = e.target.closest('input[data-ss-set]');
  if (set1) {
    // A typed value says what became of it (ours, scout 9's slice 12): "Page Width is at most 3000 px; set to 3000.", or,
    // for no number, the range and the value kept. A comma is a decimal point (typedNumber).
    const path = set1.dataset.ssSet, r = set1.type === 'text' ? set1.parentElement.querySelector('input[type="range"]') : null, held = document.activeElement === set1;
    let raw = set1.type === 'radio' ? set1.dataset.v : set1.type === 'text' ? typedNumber(set1.value) : Number(set1.value), say = '';
    const name = r?.getAttribute('aria-label')?.replace(/\s*\(.*\)$/, ''), unit = r?.dataset.unit ? ` ${r.dataset.unit}` : '', lo = Number(r?.min), hi = Number(r?.max);
    if (typeof raw === 'number' && !Number.isFinite(raw)) { if (r) say = `${name} takes a number from ${lo} to ${hi}${unit}; it stays ${r.value}.`; renderSsPanel(); }
    else {
      if (r) { const to = Math.min(hi, Math.max(lo, raw)); if (to !== raw) say = `${name} is at ${raw > hi ? 'most' : 'least'} ${to}${unit}; set to ${to}.`; raw = to; }
      setSsValue(path, raw);
    }
    const box = siteStyles.querySelector(`.ss-slide > input[type="text"][data-ss-set="${path}"]`);
    if (held && box && document.activeElement !== box && (document.activeElement === document.body || !document.activeElement?.isConnected)) caretAtEnd(box);
    if (say) sayUnder(box, say);
    return;
  }
  if (!e.target.matches('.ss-base-in')) return;
  const n = parseInt(e.target.value, 10);
  if (Number.isFinite(n)) setBaseSize(n); else renderSsPanel();
});
// Base Size: one undo step per press. The limits are the oracle's (parity/findings/CAP-BASESIZE.json).
function setSiteStyleKeys(label, change) {
  const before = JSON.stringify(model);
  model.siteStyles = change({ ...(model.siteStyles || {}) });
  commit(before, `Site Styles: ${label}`);
  renderAll();
  fitHeader();
}
function setBaseSize(px) {
  const n = Math.min(24, Math.max(12, px));
  if (n === baseSize(model.siteStyles)) { renderSsPanel(); return; }
  setSiteStyleKeys('Base Size', (st) => ({ ...st, base: n }));
}
// Reset asks first, as on the oracle. Reset clears the pack picked in that view; the theme stays.
const styleConfirm = $('ss-confirm');
let styleConfirmKind = null;
// One hide for every question: it clears the social row and the last question's classes too.
function hideStyleConfirm() { closeConfirm(styleConfirm); styleConfirmKind = null; socConfirmRow = null; }
watchConfirmEscape(styleConfirm);
function showStyleConfirm(kind) {
  socConfirmRow = null;
  styleConfirmKind = kind;
  const word = kind === 'font' ? 'font' : kind === 'form' ? 'form' : 'button', yes = kind === 'match' ? 'Continue' : kind === 'apply' ? 'Apply to all' : 'Reset';
  if (kind === 'match' || kind === 'apply' || kind === 'tier') {
    // The first two are the oracle's words. Reset of one type is ours: the oracle's was not pressed (decision 0005).
    const title = kind === 'match' ? 'Match style of primary button?' : kind === 'apply' ? 'Apply to all buttons?' : `Reset ${TIER_NAMES[ssTier]} Button`;
    const body = kind === 'match' ? `Your ${ssTier} button settings will be replaced to match the primary button style.` : kind === 'apply' ? 'Secondary and tertiary buttons will match new primary button styles.' : 'Are you sure you want to reset this button to its default settings?';
    askConfirm(styleConfirm, { title, body, yes, plain: kind !== 'tier', tall: kind === 'match' });
    return;
  }
  // Reset Color Theme is ours: the oracle's was not pressed (decision 0005), so these words are our own.
  const title = kind === 'theme' ? 'Reset Color Theme' : `Reset ${word === 'font' ? 'Font' : word === 'form' ? 'Form' : 'Button'} Pack`;
  askConfirm(styleConfirm, { title, body: kind === 'theme' ? 'Are you sure you want to reset this color theme to its default settings?' : `Are you sure you want to reset this ${word} pack to its default settings?`, yes });
}
styleConfirm.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (socConfirmRow != null) { const n = socConfirmRow, yes = b.id === 'ss-confirm-reset'; hideStyleConfirm(); if (yes) { socView = null; changeSocialList((l) => l.splice(n, 1), 'Social link deleted'); } return; }
  const kind = styleConfirmKind;
  hideStyleConfirm();
  if (b.id !== 'ss-confirm-reset') return;
  if (kind === 'theme') {
    // From a section's Colors tab no one theme is open, so all of them go back.
    setSiteStyleKeys('Reset Color Theme', (st) => { const rows = { ...(st.themeRows || {}) }; if (ssView === 'ThemeRows') delete rows[ssTheme]; st.themeRows = ssView === 'ThemeRows' && Object.keys(rows).length ? rows : undefined; if (!st.themeRows) delete st.themeRows; return st; });
    return;
  }
  if (kind === 'match' || kind === 'apply' || kind === 'tier') {
    const pack = resolveSiteStyles(model.siteStyles).button, first = tierValues(model.siteStyles, pack, 'primary');
    setSiteStyleKeys(kind === 'tier' ? `Reset ${ssTier} button` : kind === 'apply' ? 'Apply to all button types' : `Match ${ssTier} button`, (st) => {
      const all = { ...(st.buttons || {}) };
      if (kind === 'tier') delete all[ssTier];
      else if (kind === 'match') all[ssTier] = { ...first };
      else for (const t of TIERS) all[t] = { ...first };
      st.buttons = all;
      if (!Object.keys(all).length) delete st.buttons;
      return st;
    });
    return;
  }
  setSiteStyleKeys(`Reset ${kind} pack`, (st) => { delete st[kind]; if (kind === 'button') delete st.buttons; if (kind === 'form') delete st.forms; if (kind === 'font') { delete st.base; delete st.type; delete st.fontAssign; } return st; });
});
// A style pack popover (parity/findings/SITESTYLES2.json). A tile sets that part of the site's
// styles in one undo step and the popover stays open, as on the oracle.
const stylePop = $('ss-popover');
let stylePopKind = null;
let packFontsLoaded = false;
function closeStylePopover() {
  stylePreview.end();
  stylePop.hidden = true; stylePopKind = null;
  for (const c of siteStyles.querySelectorAll('[data-ss-pop]')) c.setAttribute('aria-expanded', 'false');
}
// A redraw that puts the focus back on its tile (after a pick or an undo) starts no preview: a pick ends the preview, and
// the canvas keeps the picked pack until the focus or the pointer moves on (packRedrawing, read by the focus listeners below).
let packRedrawing = false;
function renderStylePopover() {
  packRedrawing = true;
  try { packRedraw(stylePop, () => { stylePop.innerHTML = stylePopoverHtml(stylePopKind, model.siteStyles); }, document.activeElement); } finally { packRedrawing = false; }
}
bindPackKeys({ pop: stylePop, opener: () => siteStyles.querySelector(`[data-ss-pop="${stylePopKind}"]`), close: closeStylePopover });
// Escape in the panel while a pack popover is open (a press opened it and left the focus on its card, from 768 px up) closes
// the popover first, the focus on its card, as Escape in the popover does; before, it closed the whole of Site Styles and the
// focus went to its button (scout 11). Heard on the panel itself: a list or field in it takes its own Escape first, and
// ss-sheet.js's Escape (on the panel's parent and on the window) comes after.
siteStyles.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !stylePopKind || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  const card = siteStyles.querySelector(`[data-ss-pop="${stylePopKind}"]`);
  e.preventDefault(); e.stopPropagation();
  closeStylePopover();
  card?.focus();
});
function openStylePopover(kind) {
  const again = stylePopKind === kind;
  closeStylePopover();
  if (again) return;
  stylePopKind = kind;
  renderStylePopover();
  const card = siteStyles.querySelector(`[data-ss-pop="${kind}"]`);
  card.setAttribute('aria-expanded', 'true');
  stylePop.setAttribute('aria-label', `${kind} style pack`);
  stylePop.hidden = false; // shown before it is placed: the left edge needs its drawn width
  const p = stylePopoverPosition(kind, card.getBoundingClientRect().top, frame.getBoundingClientRect().right, innerHeight, document.documentElement.clientWidth, stylePop.offsetWidth);
  stylePop.style.left = `${p.left}px`; stylePop.style.top = `${p.top}px`; stylePop.style.height = `${p.height}px`;
  ssSheet.fit(stylePop); // under 768 px, below the sheet's header (ss-sheet.js)
}
function applyStylePick(t) {
  stylePreview.end();
  const before = JSON.stringify(model);
  model.siteStyles = pickedStyles(model.siteStyles, t.dataset.ssPick, t.dataset.v);
  commit(before, `Site Styles: ${t.getAttribute('aria-label')}`);
  renderAll();
  fitHeader();
}
stylePop.addEventListener('click', (e) => {
  const customize = e.target.closest('[data-ss-customize]');
  if (customize) { closeStylePopover(); ssView = customize.dataset.ssCustomize; ssSelect = null; renderSsPanel(); siteStyles.scrollTop = 0; return; }
  const t = e.target.closest('button[data-ss-pick]');
  if (!t || t.hasAttribute('data-unbuilt')) return;
  const top = stylePop.scrollTop;
  applyStylePick(t);
  stylePop.scrollTop = top;
});
// Pointing at a tile, or focusing it, shows its pack on the canvas until the pointer or focus leaves it, Escape, or a pick
// (pack-preview.js; ours). Nothing is stored while it shows.
const stylePreview = packPreview({ getDoc: () => doc, getStyles: () => model.siteStyles, head: siteStylesHead, onSwap: () => { themeColors = null; } });
onStylesWillApply = () => { stylePreview.end(); compareEnd(); };
// Compare (ss-compare.js; ours): held down by pointer, Space or Enter, the canvas draws the styles from when the panel
// opened; letting go, Escape or the pointer leaving puts the current ones back. Nothing is stored.
const ssCompare = styleCompare({ getDoc: () => doc, getStyles: () => model.siteStyles, head: siteStylesHead, onSwap: () => { themeColors = null; } });
function compareShow(on) {
  const b = siteStyles.querySelector('[data-ss-compare]'), n = siteStyles.querySelector('.ss-compare-note');
  b?.setAttribute('aria-pressed', String(on));
  if (n) n.hidden = !on;
  // The changes list (ss-changes.js) shows while held; let go, its 'Changes (n)' button takes its place.
  const cb = siteStyles.querySelector('[data-ss-changes]'), cl = siteStyles.querySelector('.ss-chg');
  if (cb) cb.hidden = on;
  if (cl) cl.hidden = !(on || ssChangesOpen);
}
let ssChangesOpen = false; // the 'Changes (n)' button was pressed; reset when Site Styles opens
siteStyles.addEventListener('click', (e) => {
  const btn = e.target.closest?.('[data-ss-changes]'), row = e.target.closest?.('[data-ss-chg-view]');
  if (btn) { ssChangesOpen = !ssChangesOpen; btn.setAttribute('aria-expanded', String(ssChangesOpen)); compareShow(ssCompare.active); return; }
  // Put back (ss-put-back.js): one style, or every listed one when the key is empty, as it was at open; one undo step.
  const put = e.target.closest?.('[data-ss-put-back]'), base = ssCompare.base, k = put?.dataset.ssPutBack;
  if (put && base) { setSiteStyleKeys(put.getAttribute('aria-label'), (st) => (k ? putBackStyle(st, base, k) : putBackAll(st, base, styleChanges(base, st)))); return; }
  if (!row) return;
  // A row opens the view holding its style; its data-ss-hit brings the row into sight (ss-search.js).
  ssChangesOpen = false; closeStylePopover(); closeDotPop(); closeFontList(); ssSelect = null; ssHelp = false;
  ssView = row.dataset.ssChgView; if (row.dataset.ssChgTier) ssTier = row.dataset.ssChgTier;
  renderSsPanel(); siteStyles.scrollTop = 0;
});
function compareHold(b) { if (!b || b.disabled) return; stylePreview.end(); if (ssCompare.hold()) compareShow(true); }
function compareEnd() { if (ssCompare.end()) compareShow(false); }
const compareBtn = (e) => e.target.closest?.('[data-ss-compare]');
siteStyles.addEventListener('pointerdown', (e) => { const b = compareBtn(e); if (b && e.button === 0) { e.preventDefault(); compareHold(b); } });
siteStyles.addEventListener('pointerup', (e) => { if (compareBtn(e)) compareEnd(); });
siteStyles.addEventListener('pointercancel', compareEnd);
siteStyles.addEventListener('pointerout', (e) => { if (compareBtn(e) && !e.target.contains(e.relatedTarget)) compareEnd(); });
siteStyles.addEventListener('keydown', (e) => { const b = compareBtn(e); if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) compareHold(b); } });
siteStyles.addEventListener('keyup', (e) => { if (compareBtn(e) && (e.key === ' ' || e.key === 'Enter')) compareEnd(); });
siteStyles.addEventListener('focusout', (e) => { if (compareBtn(e)) compareEnd(); });
addEventListener('blur', compareEnd);
const previewTile = (el) => { const t = el?.closest?.('button[data-ss-pick]'); return t && stylePop.contains(t) && !t.hasAttribute('data-unbuilt') ? t : null; };
const previewFrom = (t) => { if (t) stylePreview.hover(t.dataset.ssPick, t.dataset.v); else stylePreview.end(); };
stylePop.addEventListener('pointerover', (e) => previewFrom(previewTile(e.target)));
stylePop.addEventListener('pointerout', (e) => { if (!previewTile(e.relatedTarget)) stylePreview.end(); });
stylePop.addEventListener('focusin', (e) => { if (!packRedrawing) previewFrom(previewTile(e.target)); });
stylePop.addEventListener('focusout', (e) => { if (!packRedrawing && !previewTile(e.relatedTarget)) stylePreview.end(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { stylePreview.end(); compareEnd(); } }, true);
// A change to the styles, undo included, redraws the panel and an open popover.
onStylesApplied = () => {
  if (siteStyles.hidden || cssLive) return;
  renderSsPanel();
  renderDotPop();
  if (stylePopKind) renderStylePopover();
};

// The row handle (S4, parity/findings/S4.json): dragging it changes the section's row count by
// the drag distance over one row step (row plus gap), rounded, never below the lowest row the
// blocks need; one undo step per drag. A cancelled touch or Escape puts the rows back with no undo step.
chrome.addEventListener('pointerdown', (e) => {
  const h = e.target.closest('.sc-rows');
  if (!h || e.button !== 0) return;
  e.preventDefault(); e.stopPropagation();
  const sid = chromeSid();
  const s = S(sid);
  const fe = feEl(sid);
  if (!s || !fe) return;
  const before = JSON.stringify(model);
  const step = measure(fe).pitch;
  const start = s.rows[bp];
  const need = rowNeed(s);
  const y0 = e.clientY;
  // Over the canvas the pointer would otherwise go to the frame.
  chrome.setPointerCapture(e.pointerId);
  const move = (ev) => {
    const n = Math.max(need, start + Math.round((ev.clientY - y0) / step));
    if (n !== s.rows[bp]) { s.rows[bp] = n; renderSectionDom(sid); placeChrome(); }
  };
  const on = [[window, 'pointermove', move], [window, 'pointerup', up], [window, 'pointercancel', up], [window, 'keydown', up], [win, 'keydown', up]];
  function up(ev) {
    if (ev.type === 'keydown' && ev.key !== 'Escape') return;
    for (const [o, t, f] of on) o?.removeEventListener(t, f, true);
    if (ev.type === 'pointerup') return commit(before, `Rows of ${sid}: ${s.rows[bp]}`);
    if (ev.type === 'keydown') { ev.preventDefault(); ev.stopImmediatePropagation(); }
    if (s.rows[bp] !== start) { s.rows[bp] = start; renderSectionDom(sid); placeChrome(); }
  }
  for (const [o, t, f] of on) o?.addEventListener(t, f, true);
});

const styleMenu = $('button-style-menu');
styleMenu.addEventListener('mousedown', (e) => e.preventDefault());
styleMenu.addEventListener('click', (e) => {
  const o = e.target.closest('[data-bstyle]');
  if (!o) return;
  styleMenu.hidden = true;
  markLinkBar();
  setButtonStyle(styleMenu.dataset.sid, styleMenu.dataset.bid, o.dataset.bstyle);
});
// Its keys: open on the current style, arrows round, Enter or Space picks, the focus back on the bar (button-style-keys.js).
const styleKeys = buttonStyleKeys({ menu: styleMenu, button: () => toolbar.querySelector('[data-tb="primary"]'), open: () => toolbar.querySelector('[data-tb="primary"]')?.click() });
styleMenu.addEventListener('keydown', (e) => styleKeys.onMenuKey(e));

const pinPop = $('pin-popover');
// Each option keeps its own Offset with its unit, and one never set starts at 0px (97, CAP-U4PINTO.json, CAP-U4PINTO2.json:
// 5vh on Top, Center 0px, 3vh on Center, Bottom 0px, Center 3vh again, Top 5vh again). The others wait in kept.
function pinTo(st, k) {
  const kept = { ...(st?.kept || {}) };
  if (st) kept[st.anchor] = { offset: st.offset, ...(st.unit ? { unit: st.unit } : {}) };
  const got = kept[k] || { offset: 0 };
  delete kept[k];
  return { anchor: k, ...got, ...(Object.keys(kept).length ? { kept } : {}) };
}
function openPin(sid, bid) {
  const b = B(sid, bid);
  pinPop.dataset.sid = sid; pinPop.dataset.bid = bid;
  pinPop.innerHTML = pinPopoverHtml(lay(b).sticky);
  placePinPop();
  pinPop.hidden = false;
}
function placePinPop() {
  const btn = document.querySelector('#block-toolbar [data-tb="pin"]');
  const st = stage.getBoundingClientRect();
  if (btn) { const r = btn.getBoundingClientRect(); pinPop.style.left = `${Math.max(8, r.left + r.width / 2 - 124 - st.left)}px`; pinPop.style.top = `${r.bottom + 7 - st.top}px`; }
}
// The Button block's style menu sits 12px under its Primary button, 37px left of it.
function placeStyleMenu() {
  const btn = toolbar.querySelector('[data-tb="primary"]');
  if (!btn) return;
  const r = btn.getBoundingClientRect(), st = stage.getBoundingClientRect();
  styleMenu.style.left = `${r.left - 37 - st.left}px`; styleMenu.style.top = `${r.bottom + 12 - st.top}px`;
}
// A canvas scroll or window resize moves the toolbar; Pin's popover, the bar's Link editor and the style menu go with their button.
function placeBarPopovers() {
  if (toolbar.hidden) return;
  if (!pinPop.hidden) placePinPop();
  if (!linkPop.hidden && linkFromBar) placeLinkPop();
  if (!styleMenu.hidden) placeStyleMenu();
}
function setPin(change, label) {
  const b = B(pinPop.dataset.sid, pinPop.dataset.bid);
  if (!b) return;
  const before = JSON.stringify(model);
  change(lay(b));
  renderSectionDom(pinPop.dataset.sid);
  commit(before, label);
  if (lay(b).sticky) openPin(pinPop.dataset.sid, pinPop.dataset.bid);
  else pinPop.hidden = true; // Remove Pin closes the popover (CAP-U4PINTO.json, CAP-U4UNPIN.json: no Offset field, both reads).
}
// Both popovers open and close from many places; the toolbar's aria-expanded follows them.
for (const pop of [pinPop, linkPop]) new MutationObserver(() => markLinkBar()).observe(pop, { attributes: true, attributeFilter: ['hidden'] });
pinPop.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
pinPop.addEventListener('click', (e) => {
  const o = e.target.closest('[data-pin]');
  if (!o) return;
  const k = o.dataset.pin;
  setPin((L) => { if (k === 'remove') { L.unpinned = L.sticky; delete L.sticky; } else L.sticky = pinTo(L.sticky, k); }, k === 'remove' ? 'Removed the pin' : `Pinned to ${k}`);
});
// The field wants a number and a unit, exactly so: anything else stays as typed until the field is
// left, then goes back. No limit on the number; the slider only shows what fits its range.
// The number is digits, or digits then a point and digits, or a point and digits: the strings and groups the old
// /^(-?\d*\.?\d+)(...)$/ took, where \d* and \d+ could split a run of digits at every place, so a pasted run of
// 40,000 digits with no unit took about 2.5 s on Enter or leaving the field. Now each run of digits has one way to be read.
const PIN_VALUE = /^(-?(?:\d+(?:\.\d+)?|\.\d+))(px|em|rem|vh|vw|%)$/;
function applyPinField(f, revert) {
  const L = lay(B(pinPop.dataset.sid, pinPop.dataset.bid));
  const m = f.value.match(PIN_VALUE);
  if (!L?.sticky) return;
  if (!m) { if (revert) f.value = `${L.sticky.offset}${L.sticky.unit || 'px'}`; return; }
  const offset = parseFloat(m[1]), unit = m[2];
  if (offset === L.sticky.offset && unit === (L.sticky.unit || 'px')) return;
  const before = JSON.stringify(model);
  L.sticky = { ...L.sticky, offset, unit };
  if (unit === 'px') delete L.sticky.unit;
  renderSectionDom(pinPop.dataset.sid);
  commit(before, `Pin offset ${f.value}`);
  pinPop.querySelector('[data-pin-range]').value = pinRangeValue(offset);
}
// The slider moves the block as it goes, and each new value is its own undo step (r42 on the
// oracle: five values in one drag took five undos).
pinPop.addEventListener('input', (e) => {
  if (!e.target.matches('[data-pin-range]')) return;
  const L = lay(B(pinPop.dataset.sid, pinPop.dataset.bid));
  if (!L?.sticky) return;
  const before = JSON.stringify(model);
  const offset = Number(e.target.value), unit = L.sticky.unit;
  L.sticky = { ...L.sticky, offset }; // It keeps the unit (CAP-U4PINUNIT.json, CAP-U4PINDRAG.json).
  renderSectionDom(pinPop.dataset.sid);
  commit(before, `Pin offset ${offset}${unit || 'px'}`);
  pinPop.querySelector('[data-pin-offset]').value = `${offset}${unit || 'px'}`;
});
pinPop.addEventListener('focusout', (e) => { if (e.target.matches('[data-pin-offset]')) applyPinField(e.target, true); });
// Keys typed here stay here: an arrow on the slider must not nudge the block.
pinPop.addEventListener('keydown', (e) => {
  if (!e.metaKey && !e.ctrlKey) e.stopPropagation();
  if (e.key === 'Enter' && e.target.matches('[data-pin-offset]')) applyPinField(e.target, false);
  // Escape hands the focus back to the toolbar's Pin button, not to the body.
  if (e.key === 'Escape') { pinPop.hidden = true; document.querySelector('#block-toolbar [data-tb="pin"]')?.focus(); }
});


// Add a Section (U10): the panel remembers where the new section goes.
const addSectionPanel = $('add-section-panel');
let addSectionAt = null, addSectionOpener = null;
let addSectionCat = 'Intro';
const sectionsRemoved = sectionTrash(undefined, { page }); // kept in the tab's sessionStorage for this page (trash-keep.js)
let addSectionSize = 'medium';
// Other Pages' list, read once each time the panel opens (null while it is read).
let otherPages = null, otherPagesRead = 0;
function readOtherPages() {
  const run = ++otherPagesRead;
  otherPages = null;
  loadOtherPages(page, async (name) => (name ? pageStart(name) : demoModel())).then((list) => {
    if (run !== otherPagesRead) return;
    otherPages = list;
    if (!addSectionPanel.hidden && addSectionCat === 'Other Pages') renderAddSection();
  });
}
const rename = savedRename(addSectionPanel);
savedTileKeys(addSectionPanel, rename);
const search = savedSearch(addSectionPanel, () => renderAddSection());
hitKeys(addSectionPanel); // Add a Section's search hits from the keyboard (addsec-search.js)
// The last Remove in Saved, kept for its Undo note: { entry, index }. The note goes after 8 s, on the next Remove
// (which takes its place) or when the panel closes.
let unsaved = null, unsavedTimer = 0;
function dropUnsaved() { clearTimeout(unsavedTimer); unsaved = null; }
function saveSection(sid, typed, how) {
  const s = S(sid);
  const name = typed?.trim() || sectionName(s, blockWords); // a stack's blocks count too (section-outline.js)
  keepSaved(name, JSON.parse(JSON.stringify(s)), how);
  updateUi();
}
// A name already in Saved (saved-replace.js): Replace puts the new copy in that entry's place, with an Undo note that
// puts the old one back while the new one is still there; Keep Both saves it as 'Hero 2'.
const savedTaken = (name) => !!sameName(savedSections(), name);
let replaced = null; // { id, old }: the last Replace, for its note's Undo
const replacedNote = undoToast({ host: stage, top: () => [0, replaced], undo: () => {
  const r = replaced; replaced = null;
  if (r && savedSections().some((x) => x?.id === r.id)) writeSaved(replaceSaved(savedSections(), r.id, r.old));
  if (!addSectionPanel.hidden && addSectionCat === 'Saved') renderAddSection();
  updateUi();
} });
window.addEventListener('keydown', replacedNote.key, true);
function keepSaved(name, section, how) {
  const list = savedSections(), old = sameName(list, name), entry = { id: newId(), name, section };
  if (old && how === 'replace') {
    entry.name = old.name;
    if (!writeSaved(replaceSaved(list, old.id, entry))) { fail('This browser has no room to save the section'); return; }
    replaced = { id: entry.id, old };
    note(`Updated saved section: ${old.name}`);
    removedNote.hide();
    replacedNote.show(`Updated saved section: ${old.name}`);
    return;
  }
  if (old && how === 'keep') entry.name = nextName(list, name);
  if (writeSaved([...list, entry])) note(`Saved section: ${entry.name}`); else fail('This browser has no room to save the section');
}
// Save Blocks as Section (group-save.js): the menu's block, or the group it was pressed in, kept as a saved section
// under the name typed in Save Section's box. The page does not change: no undo step.
function saveBlocksAsSection(sid, ids, at) {
  const s = sid && sectionOfBlocks(S(sid) || { blocks: [] }, ids, newId);
  if (!s) return;
  const opener = { isConnected: false, getBoundingClientRect: () => ({ left: at.left, bottom: at.top }) };
  openSaveName({ opener, name: sectionName(s, blockWords), taken: savedTaken, again: () => blockEl(ids[0]), save: (typed, how) => {
    keepSaved(typed?.trim() || sectionName(s, blockWords), s, how);
    if (!addSectionPanel.hidden && addSectionCat === 'Saved') renderAddSection();
    updateUi();
  } });
}
// Position and Size from the block menu (block-position.js): the block, or the group's box, placed by typed cells in one
// undo step; the section grows rows when needed. A Text's height may not go under its words.
function openPosition(sid, ids, focus) {
  normalize(sid);
  const now = () => ids.map((id) => B(sid, id));
  const blocks = now(), group = blocks.length > 1;
  if (blocks.some((b) => !b)) return;
  const cur = () => (group ? boxOf(now().map((b) => lay(b).area)) : lay(now()[0]).area);
  const fr = frame.getBoundingClientRect(), rs = ids.map((id) => blockEl(id)?.getBoundingClientRect()).filter(Boolean);
  if (!rs.length) return;
  const rect = { left: fr.left + Math.min(...rs.map((r) => r.left)), right: fr.left + Math.max(...rs.map((r) => r.right)), top: fr.top + Math.min(...rs.map((r) => r.top)), bottom: fr.top + Math.max(...rs.map((r) => r.bottom)) };
  const keep = !group && lockStart(blocks[0].type), minHeight = !group && blocks[0].type === 'text' ? contentRows(blocks[0], measure(feEl(sid))) : 1;
  openPositionBox({ rect, fields: fieldsOf(cur()), group, locked: anyLocked(blocks) ? LOCK_NOTE : '', back: () => blockEl(ids[0]), view: bp, focus, keep, minHeight,
    apply: (typed) => {
      const bs = now();
      if (bs.some((b) => !b) || anyLocked(bs)) return null;
      const a = cur();
      if (group) Object.assign(typed, { width: a[3] - a[1], height: a[2] - a[0] });
      const minHeight = !group && bs[0].type === 'text' ? contentRows(bs[0], measure(feEl(sid))) : 1;
      const r = areaFrom(typed, bp, { minHeight, group });
      if (r.errors) return r.errors;
      const before = JSON.stringify(model), dr = r.area[0] - a[0], dc = r.area[1] - a[1];
      if (group) bs.forEach((b) => { const o = lay(b).area; lay(b).area = [o[0] + dr, o[1] + dc, o[2] + dr, o[3] + dc]; });
      else lay(bs[0]).area = r.area;
      growRows(S(sid));
      renderSectionDom(sid);
      commit(before, `Placed ${ids.length > 1 ? `${ids.length} blocks` : ids[0]} at ${r.area.join('/')}`);
      return null;
    } });
}
// The redraw replaces the pressed control, so focus goes back to its new copy (else to Close):
// with focus on the body, the panel's own keydown never sees Escape.
function renderAddSection(pressed) {
  const nav = addSectionPanel.querySelector('.as-nav');
  const top = nav ? nav.scrollTop : 0;
  const had = addSectionPanel.contains(document.activeElement) ? document.activeElement : pressed;
  const key = had?.dataset.asSearch != null ? '[data-as-search]'
    : had?.dataset.asCat != null ? `[data-as-cat="${CSS.escape(had.dataset.asCat)}"]`
    : had?.dataset.asView != null ? `[data-as-view="${CSS.escape(had.dataset.asView)}"]`
    : had?.dataset.asUnsave != null ? '[data-as-undo]'
    : had?.dataset.asFile != null ? `[data-as-file="${CSS.escape(had.dataset.asFile)}"]:not(:disabled)` : null;
  const gone = sectionsRemoved.list(model.sections);
  if (addSectionCat === 'Removed' && !gone.length) addSectionCat = 'Intro';
  addSectionPanel.innerHTML = addSectionPanelHtml(addSectionCat, savedSections(), addSectionSize, unsaved ? unsaved.entry?.name || 'Blank section' : null, search.query, otherPages, gone);
  addSectionPanel.querySelector('.as-nav').scrollTop = top;
  if (had) (addSectionPanel.querySelector(key) || addSectionPanel.querySelector('.as-close')).focus({ preventScroll: true });
  search.restore();
}
function openAddSection(sid, below, opener, replace = false, footer = false) {
  closeFloating(); closeSectionPanel();
  addSectionAt = { sid, below, replace, footer }; // replace: the pick takes the section's place (blank-hint.js, Pick a Layout); footer: the pick goes in model.footer (footer-sections.js)
  addSectionOpener = opener || null;
  addSectionCat = 'Intro';
  addSectionSize = 'medium';
  dropUnsaved(); search.reset(); readOtherPages();
  addSectionPanel.innerHTML = '';
  renderAddSection();
  addSectionPanel.hidden = false;
  addSectionPanel.querySelector('.as-close').focus();
}
// A close that adds nothing gives the focus back to the Add Section button that opened it.
function closeAddSection(back = true) {
  addSectionPanel.hidden = true; addSectionAt = null; rename.id = null; dropUnsaved();
  const o = addSectionOpener; addSectionOpener = null;
  // The section's buttons may have been redrawn meanwhile: then its new copy takes the focus.
  const to = o?.isConnected ? o : o && chrome.querySelector(`button[data-sc="${o.dataset.sc}"]`);
  if (back && to) to.focus({ preventScroll: true });
}
addSectionPanel.addEventListener('click', (e) => {
  if (e.target === addSectionPanel) { closeAddSection(); return; }
  const a = e.target.closest('[data-as], [data-as-cat], [data-as-view], [data-as-saved], [data-as-page-section], [data-as-unsave], [data-as-undo], [data-as-rename], [data-as-file], [data-as-removed], [data-as-template], [data-as-clear], .as-item, .as-classic');
  if (!a) return;
  e.preventDefault();
  if (a.dataset.as === 'close') { closeAddSection(); return; }
  if (a.dataset.asView) { addSectionSize = a.dataset.asView; renderAddSection(a); return; }
  if (a.dataset.asCat) {
    addSectionCat = a.dataset.asCat;
    search.reset();
    renderAddSection(a);
    if (e.detail === 0 && matchMedia('(width < 768px)').matches) {
      addSectionPanel.querySelector('.as-templates button:not(:disabled)')?.focus();
    }
    return;
  }
  // No sections match's Clear: the search box empty again, the focus in it.
  if (a.dataset.asClear != null) { search.reset(); renderAddSection(); addSectionPanel.querySelector('[data-as-search]')?.focus({ preventScroll: true }); return; }
  if (a.dataset.asUnsave) {
    dropUnsaved();
    unsaved = removeSavedKeep(a.dataset.asUnsave);
    if (unsaved) unsavedTimer = setTimeout(() => {
      unsaved = null;
      const n = addSectionPanel.querySelector('.as-saved-undo');
      if (n?.contains(document.activeElement)) addSectionPanel.querySelector('.as-close').focus({ preventScroll: true });
      n?.remove();
    }, 8000);
    renderAddSection(a); return;
  }
  // Undo puts the entry back in its place; the focus goes to its tile's add button.
  if (a.dataset.asUndo != null) {
    const kept = unsaved;
    dropUnsaved();
    if (kept) restoreSaved(kept);
    renderAddSection(a);
    if (kept) addSectionPanel.querySelector(`[data-as-saved="${CSS.escape(kept.entry.id)}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (a.dataset.asRename) { rename.start(a.dataset.asRename); return; }
  if (a.dataset.asFile === 'download') { downloadSaved(); return; }
  if (a.dataset.asFile === 'open') { const f = addSectionPanel.querySelector('[data-as-file-input]'); f.value = ''; f.click(); return; }
  const insert = (s, label) => {
    const before = JSON.stringify(model);
    const list = addSectionAt.footer ? model.footer : model.sections, i = list.findIndex((x) => x.id === addSectionAt.sid), swap = addSectionAt.replace && i >= 0;
    list.splice(i < 0 ? list.length : i + (addSectionAt.below && !swap ? 1 : 0), swap ? 1 : 0, s);
    closeAddSection(false);
    commit(before, label);
    renderAll();
    const el = feEl(s.id)?.closest('section');
    el?.scrollIntoView({ block: 'center' });
    // The focus goes to the new section, with its ring, by mouse or keys (scout 5; before, it fell to <body>): its first block
    // shown in this view, else its first button shown (an empty section's Add Block or Pick a Layout), else the canvas.
    const shown = (q) => [...(el?.querySelectorAll(q) || [])].find((x) => x.getClientRects().length);
    const to = shown('.fe-block[tabindex="0"]') || shown('button');
    frame.focus({ preventScroll: true });
    to?.focus({ preventScroll: true, focusVisible: true });
  };
  if (a.dataset.as === 'blank' && addSectionAt) insert(blankSection(newId()), 'Added a blank section');
  // A template (section-templates.js): its blocks with new ids, one undo step named after it.
  const tpl = a.dataset.asTemplate && addSectionAt && templateSection(a.dataset.asTemplate, newId);
  if (tpl) insert(tpl, `Added ${templateName(a.dataset.asTemplate)}`);
  // Removed: the section as it was, its own ids kept (none of them is on the page), off the list.
  const back = a.dataset.asRemoved != null && addSectionAt && sectionsRemoved.list(model.sections).some((x) => x.id === a.dataset.asRemoved) && sectionsRemoved.take(a.dataset.asRemoved);
  if (back) insert(back, 'Put back a section');
  const saved = a.dataset.asSaved && savedSections().find((x) => x.id === a.dataset.asSaved);
  if (saved && addSectionAt) {
    const s = JSON.parse(JSON.stringify(saved.section));
    copySectionIds(s, model.sections, newId);
    insert(s, 'Added a saved section');
  }
  // Other Pages: a copy of that page's section, with new ids for it and its blocks.
  const from = a.dataset.asPageSection != null && otherPages?.find((p) => (p.name ?? '') === a.dataset.asPage);
  const src = from && from.sections?.[Number(a.dataset.asPageSection)];
  if (src && addSectionAt) {
    const s = JSON.parse(JSON.stringify(src));
    copySectionIds(s, model.sections, newId);
    insert(s, `Added a section from ${from.title}`);
  }
});
// Saved's Download: every saved section in one file, which Open file in another browser adds to its list.
function downloadSaved() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(savedSections(), null, 2)], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'saved-sections.json' });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
addSectionPanel.addEventListener('change', async (e) => {
  const input = e.target.closest?.('[data-as-file-input]'), file = input?.files?.[0];
  if (!file) return;
  if (file.size > SAVED_FILE_MAX) { fail('This file is larger than 5 MB'); return; }
  const r = mergeSaved(savedSections(), await file.text());
  if (r.refused) fail('This file holds no saved sections');
  else if (!r.added) note('These saved sections are already here');
  else if (writeSaved(r.list)) note(`Added ${r.added} saved section${r.added === 1 ? '' : 's'}`); else fail('This browser has no room to save the sections');
  if (!addSectionPanel.hidden) renderAddSection(addSectionPanel.querySelector('[data-as-file="open"]'));
});
choiceArrows(addSectionPanel); // View size: one Tab stop, moved by the arrows (stroke-keys.js)
// A modal dialog: Tab and Shift+Tab go round its own controls, and no key reaches the editor behind.
addSectionPanel.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.stopPropagation(); closeAddSection(); return; }
  // Other keys stay here too: Cmd+Z would undo the page behind, Delete take its block, Cmd+Shift+P hide the dialog in Preview.
  if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') { e.stopPropagation(); if (e.metaKey || e.ctrlKey) e.preventDefault(); return; }
  if (e.key !== 'Tab') return;
  const all = [...addSectionPanel.querySelectorAll('button, a[href], [data-as-search]')].filter((x) => !x.disabled), at = all.indexOf(document.activeElement);
  if (!all.length) return;
  if (at < 0 || (e.shiftKey ? at === 0 : at === all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
});

function closeFloating() { if (vAlignOpen) { vAlignOpen = null; placeToolbar(); } $('button-style-menu').hidden = true; $('pin-popover').hidden = true; closeAddMenu(); layersPanel.hidden = true; contextMenu.hidden = true; $('arrange-menu').hidden = true; if (linkPop.dataset.cleared) closeLinkPopover(); linkPop.hidden = true; markLinkBar(); closeLayouts(); }
addMenu.addEventListener('input', (e) => {
  if (e.target.matches('[data-am="search"]')) updateAddMenu();
});
// A text block is named by its text, cut by CSS (the oracle row label holds at least the
// first 48 characters, gap review 2026-11-04).
// A block's tile name, as the add menu and Layers name it: a stand-in's label, else its type.
const tileName = (b) => { const n = b.label && b.type === 'shape' ? b.label : b.type; return n[0].toUpperCase() + n.slice(1); };
const layerLabel = (b) => b.layerName || (b.type === 'text' ? blockWords(b) || 'Text' : tileName(b));
function layerRows(s) {
  // picked.includes(b.id) from one Set of the group (group-has.js), not a scan of the group per row: with all n blocks of
  // a big section picked, every Layers draw took the square of n. picked.includes is read before b.id, as before, and
  // is still what is asked if the page replaces includes. Keep the dense picked copy private to this draw.
  const picked = sel?.sid === s.id ? [sel.bid, ...(sel.more || [])] : [], isPicked = hasPickedId(picked, (o) => picked.includes(o.id));
  const row = (b, kidOf) => rowWithWords({ id: b.id, kidOf, type: tileName(b), on: isPicked(b), hidden: !!lay(b).hidden, locked: !!b.locked, own: hasOverrides(b), label: layerLabel(b), only: onlyIn(b, bp) ? ONLY_LABEL[bp] : '' }, b, blockWords); // and what its block holds (layers-words.js)
  // A stack's children follow it, one step in (S3.json children).
  return [...s.blocks].sort((a, b) => lay(b).z - lay(a).z).flatMap((b) => [row(b), ...(b.children || []).map((c) => row(c, b.id))]);
}
// Lock or unlock blocks: one undo step (block-lock.js).
function lockBlocks(sid, ids) {
  const before = JSON.stringify(model);
  const label = toggleLocked(ids.map((id) => B(sid, id)));
  renderSectionDom(sid);
  commit(before, label);
  if (!layersPanel.hidden) renderLayersPanel();
  if (layoutsSid === sid) renderLayouts(); // its held note comes and goes with the lock
}
function renderLayersPanel() {
  const s = S(layersPanel.dataset.sid);
  if (!s) { layersPanel.hidden = true; return; }
  const rows = layerRows(s);
  layersWalk.draw(() => keepLayersFocus(layersPanel, () => layersFilter.draw(() => { layersPanel.innerHTML = layersPanelHtml(rows, bp === 'mobile') + trash.footHtml(s.id, model); }, rows)));
}
// The Filter blocks box under the title narrows the rows (layers-filter.js); its words last until Layers opens again.
// A stack's row folds its blocks away and opens them again (layers-fold.js); the folds last until Layers opens again.
const layersFold = bindLayersFold(layersPanel, { redraw: () => renderLayersPanel() });
const layersFilter = bindLayersFilter(layersPanel, layersFold);
// Layers' Removed (n) row: Put Back brings a block removed in this visit back at its old cells, or the first free rows below
// them, as Paste steps (a stack's child into its stack at its old place, or on the stack's cells when the stack is gone);
// it is selected, and the step is one undo step (block-trash.js; ours, not read on the oracle).
const trash = blockTrash(layersPanel, { redraw: () => renderLayersPanel(), putBack: (sid, id, b, where) => {
  const s = S(sid);
  if (!s) return;
  const before = JSON.stringify(model);
  if (placeBack(s, b, where)) { sel = { sid, bid: id }; renderSectionDom(sid); commit(before, 'Put back a block'); renderLayersPanel(); return; }
  const a = b.layout.desktop.area;
  // Any block on part of its cells counts, not only one on exactly the same cells.
  const taken = (r) => s.blocks.some((o) => overlaps(o.layout.desktop.area, r));
  for (let k = 0; k < 50 && taken(a); k++) { a[0]++; a[2]++; }
  for (const bpName of ['desktop', 'mobile']) {
    if (!b.layout[bpName]) continue;
    b.layout[bpName].z = Math.max(0, ...s.blocks.map((o) => o.layout[bpName]?.z ?? 0)) + 1;
    s.rows[bpName] = Math.max(s.rows[bpName], b.layout[bpName].area[2] - 1);
  }
  s.blocks.push(b);
  sel = { sid, bid: id };
  renderSectionDom(sid);
  commit(before, 'Put back a block');
  renderLayersPanel();
} });
// Previous and Next section arrows walk the page's sections in the open panel (layers-walk.js).
const layersWalk = bindLayersWalk(layersPanel, { sids: () => model.sections.map((x) => x.id), sectionEl, frame: () => frame, stage: () => stage, open: (sid) => { layersPanel.dataset.sid = sid; layersFilter.reset(); renderLayersPanel(); markChromeOpen(); } });
layersPanel.addEventListener('click', (e) => {
  if (rowDragged) return;
  const lock = e.target.closest('[data-lock]');
  if (lock) { e.stopPropagation(); lockBlocks(layersPanel.dataset.sid, [lock.dataset.lock]); return; }
  const eye = e.target.closest('[data-unhide]');
  if (eye) { e.stopPropagation(); unhideBlock(layersPanel.dataset.sid, eye.dataset.unhide); return; }
  const hide = e.target.closest('[data-hide]');
  if (hide) {
    e.stopPropagation();
    const before = JSON.stringify(model), sid = layersPanel.dataset.sid;
    hideBlocks(sid, [hide.dataset.hide], bp);
    renderSectionDom(sid);
    commit(before, `Hid ${hide.dataset.hide} on ${bp}`);
    renderLayersPanel();
    return;
  }
  const li = e.target.closest('li[data-layer]');
  if (li && B(layersPanel.dataset.sid, li.dataset.layer) && lay(B(layersPanel.dataset.sid, li.dataset.layer)).hidden) return;
  // A row's phone mark takes its block and opens the block panel's Phone overrides menu under the mark (ours).
  if (e.target.closest('[data-phone-mark]')) { e.stopPropagation(); select({ sid: layersPanel.dataset.sid, bid: li.dataset.layer }); renderLayersPanel(); if (phoneMenu.hidden) openPhoneMenu(phoneMenu, layersPanel.querySelector(`[data-phone-mark="${li.dataset.layer}"]`)); else closePhoneMenu(); return; }
  if (li) pressLayerRow(li, e.shiftKey);
});
// A row's name is given from the row (layers-rename.js): one undo step; an empty name takes the block's own name away.
bindLayersRename(layersPanel, { rename: (bid, name) => {
  const sid = layersPanel.dataset.sid, b = B(sid, bid);
  if (!b || (b.layerName || '') === name) return;
  const before = JSON.stringify(model);
  if (name) b.layerName = name; else delete b.layerName;
  renderSectionDom(sid);
  commit(before, 'Renamed a block');
  renderLayersPanel();
} });
// A row's press picks its block alone; with Shift the block joins the selection or leaves it, as on the canvas (X8,
// ours, not read on the oracle). A stack's child is picked alone, as before.
function pressLayerRow(li, shift) {
  const sid = layersPanel.dataset.sid, bid = li.dataset.layer;
  if (shift && !li.dataset.kidOf) shiftPick(sid, bid); else select({ sid, bid });
  renderLayersPanel();
}
// One list of rows (the section's blocks, or one stack's children) in a new order, front first: the blocks are
// numbered 1 to n, the front row highest.
function orderLayers(sid, kidOf, order) {
  if (kidOf) { const st = B(sid, kidOf); st.children.sort((p, q) => order.indexOf(p.id) - order.indexOf(q.id)); }
  else order.forEach((id, k) => { lay(B(sid, id)).z = order.length - k; });
}
// A focused row answers Enter and Space as a click. ArrowUp and ArrowDown go to the row above or below, Home and End to
// the first and last. Alt+ArrowUp or Alt+ArrowDown moves the row's block one place toward the front or back among its own,
// as a drag does: one undo step, and the focus stays on the row (J08 with J14; ours, not read on the oracle).
layersPanel.addEventListener('keydown', (e) => {
  // The filter and rename field handle their own Escape first. Closing Layers must precede the editor's deselection.
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    const sid = layersPanel.dataset.openerSid || layersPanel.dataset.sid;
    closeFloating();
    const section = sectionEl(sid);
    if (!section?.getClientRects().length || folds.has(sid)) { frame.focus({ preventScroll: true }); return; }
    // Walking to another section can remove the original button. Bring its section back before restoring focus.
    const bounds = section.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= frame.contentWindow.innerHeight) keepSectionInView(section, frame.contentWindow);
    if (chrome.hidden || chromeSid() !== sid) {
      if (sel && sel.sid !== sid) select(null);
      chromeKeys.open(sid, !sel, 'layers');
    } else {
      placeChrome();
      refocusChrome(chrome, 'layers');
    }
    return;
  }
  const li = e.target;
  if (!li.matches('li[data-layer]')) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); li.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: e.shiftKey })); return; }
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  const all = [...layersPanel.querySelectorAll('li[data-layer]')];
  // Delete or Backspace removes the row's block, a child from its stack, as the canvas Delete does: one undo step, and the
  // focus goes to the row now in its place, else the last row, else the section's Layers button (J14; ours, not read).
  if (!e.altKey && (e.key === 'Delete' || e.key === 'Backspace')) {
    e.preventDefault(); e.stopPropagation();
    const sid = layersPanel.dataset.sid, at = all.indexOf(li), before = JSON.stringify(model);
    if (anyLocked([B(sid, li.dataset.layer)])) { note(sayLocked()); return; }
    removeOne(sid, li.dataset.layer);
    if (sel?.sid === sid && [sel.bid, ...(sel.more || [])].some((id) => !B(sid, id))) sel = null;
    renderSectionDom(sid);
    commit(before, 'Removed 1 block');
    removedNote.show('Removed 1 block');
    renderLayersPanel();
    const rows = [...layersPanel.querySelectorAll('li[data-layer]')];
    (rows[Math.min(at, rows.length - 1)] || chrome.querySelector('button[data-sc="layers"]'))?.focus();
    return;
  }
  if (!e.altKey) {
    const shown = all.filter((r) => !r.hidden); // rows the Filter box left
    const at = shown.indexOf(li), to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: shown.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault(); e.stopPropagation();
    shown[Math.max(0, Math.min(shown.length - 1, to))].focus();
    return;
  }
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault(); e.stopPropagation();
  const order = all.filter((r) => r.dataset.kidOf === li.dataset.kidOf).map((r) => r.dataset.layer);
  const at = order.indexOf(li.dataset.layer), to = at + (e.key === 'ArrowUp' ? -1 : 1);
  if (to < 0 || to >= order.length) return;
  order.splice(to, 0, order.splice(at, 1)[0]);
  const sid = layersPanel.dataset.sid, before = JSON.stringify(model);
  orderLayers(sid, li.dataset.kidOf, order);
  renderSectionDom(sid);
  commit(before, 'Reordered layers');
  renderLayersPanel();
});
// Dragging a row (Z3, parity/findings/LAYERS.json): it follows the pointer over a blue slot, the other
// rows make way when its edge crosses their center, and the drop numbers the blocks 1 to n, the front
// row highest. One undo step.
let rowDragged = false; // the click that ends a drag selects nothing
// A row pointed at or focused rings its block on the canvas, a hidden block's a dashed ghost (layers-point.js).
bindLayersPoint(layersPanel, { setHover, measure, view: () => win,
  at: (sid, bid) => { const b = S(sid) && B(sid, bid); return b ? { fe: feEl(sid), area: parentStack(sid, bid) ? null : lay(b).area, hidden: !!lay(b).hidden, el: blockEl(bid) } : null; } });
layersPanel.addEventListener('pointerdown', (e) => {
  rowDragged = false;
  const li = e.target.closest('li[data-layer]');
  if (!li || e.button !== 0 || e.target.closest('[data-unhide]')) return;
  const sid = layersPanel.dataset.sid;
  const list = li.parentElement;
  // A row moves among its own: the section's blocks, or one stack's children.
  const rows = [...list.children].filter((r) => r.dataset.kidOf === li.dataset.kidOf);
  const from = rows.indexOf(li);
  const box = li.getBoundingClientRect();
  const pitch = rows.length > 1 ? rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().top : box.height;
  const x0 = e.clientX, y0 = e.clientY;
  let ghost = null;
  // A row leaving its own place jumps. Any other move slides, the slot's too (CAP-Z3PATH.json, CAP-Z3PATH2.json).
  let places = [...rows];
  const placeRow = (to) => {
    const others = rows.filter((r) => r !== li);
    const next = others[to] || (li.dataset.kidOf ? others[others.length - 1].nextSibling : null);
    if (li.nextSibling === next || li === next) return;
    const tops = new Map(rows.map((r) => [r, r.getBoundingClientRect().top]));
    const was = places;
    list.insertBefore(li, next);
    places = [...list.children].filter((r) => r.dataset.kidOf === li.dataset.kidOf);
    for (const r of rows) {
      if (was.indexOf(r) === places.indexOf(r)) continue;
      r.getAnimations().forEach((a) => a.cancel());
      if (was.indexOf(r) !== rows.indexOf(r)) r.animate([{ transform: `translateY(${tops.get(r) - r.getBoundingClientRect().top}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease' });
    }
  };
  const move = (ev) => {
    const d = ev.clientY - y0;
    // It starts past 8px on the slant. The move that starts it does nothing else (CAP-Z3PATH.json).
    if (!ghost) {
      if (Math.hypot(ev.clientX - x0, d) <= 8) return;
      ghost = li.cloneNode(true);
      ghost.classList.add('lp-ghost');
      Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, fontFamily: getComputedStyle(li).fontFamily });
      document.body.append(ghost);
      li.classList.add('is-slot');
      return;
    }
    ghost.style.transform = `translateY(${d}px)`;
    const passed = Math.floor((Math.abs(d) + box.height / 2 + 1) / pitch);
    placeRow(Math.max(0, Math.min(rows.length - 1, from + Math.sign(d) * passed)));
  };
  const stop = () => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', giveUp);
    doc.removeEventListener('pointerup', giveUp);
    document.removeEventListener('keydown', onEscape, true);
    doc.removeEventListener('keydown', onEscape, true);
    li.classList.remove('is-slot');
    rows.forEach((r) => r.getAnimations().forEach((a) => a.cancel()));
  };
  // The page's frame keeps its own moves and release. Let go over it, press Escape, or lose the pointer: nothing moves and the
  // panel closes (CAP-Z3PATH.json, CAP-Z3PATH2.json).
  const giveUp = () => {
    stop();
    if (!ghost) return;
    ghost.remove();
    renderLayersPanel();
    closeFloating();
  };
  const onEscape = (ev) => { if (ev.key === 'Escape') giveUp(); };
  const up = () => {
    stop();
    if (!ghost) return;
    rowDragged = true;
    const before = JSON.stringify(model);
    const order = [...list.children].filter((r) => r.dataset.kidOf === li.dataset.kidOf).map((r) => r.dataset.layer);
    orderLayers(sid, li.dataset.kidOf, order);
    const moved = order[from] !== li.dataset.layer;
    if (moved) { renderSectionDom(sid); commit(before, 'Reordered layers'); }
    else model = JSON.parse(before);
    renderLayersPanel();
    // The ghost flies to where the row now is, over the row (CAP-Z3PATH2.json).
    const home = layersPanel.querySelector(`li[data-layer="${li.dataset.layer}"]`);
    const end = home ? home.getBoundingClientRect().top - box.top : 0;
    ghost.animate([{ transform: getComputedStyle(ghost).transform }, { transform: `translateY(${end}px)` }], { duration: 250, easing: 'ease' }).finished.then(() => ghost.remove(), () => ghost.remove());
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', giveUp);
  doc.addEventListener('pointerup', giveUp);
  document.addEventListener('keydown', onEscape, true);
  doc.addEventListener('keydown', onEscape, true);
});
let menuGroup = null;
// The blocks the block menu acts on: the group it opened on, else the selection.
const menuIds = () => (menuGroup?.sid === sel.sid && menuGroup.ids.includes(sel.bid) ? menuGroup.ids : [sel.bid, ...(sel.more || [])]);
function onContextMenu(e) {
  if (document.body.classList.contains('is-preview')) return;
  if (isPickUnder(e) && !gesture && pickList.open(e)) return; // Cmd+right press: the blocks under the pointer (pick-under.js)
  const blk = e.target.closest('.fe-block');
  if (!blk && !gesture) { openSectionMenu(e); return; }
  if (!blk || gesture) return;
  e.preventDefault();
  delete contextMenu.dataset.sid; contextMenu.setAttribute('aria-label', 'Block actions');
  const sid = blk.closest('section').dataset.sectionId;
  // A right press on a group leaves that one block selected (CAP-COPYANIM.json).
  // The group stays the menu's for Save Blocks as Section.
  menuGroup = sel?.sid === sid && sel.more?.length && [sel.bid, ...sel.more].includes(blk.dataset.blockId) ? { sid, ids: [sel.bid, ...sel.more] } : null;
  if (sel?.bid !== blk.dataset.blockId || sel.more?.length) select({ sid, bid: blk.dataset.blockId });
  closeFloating();
  const kin = sameKind(S(sid), blk.dataset.blockId, bp, tileName);
  const canAddAfter = !S(sid).locked && !lockedParent(S(sid).blocks, menuGroup?.ids || [blk.dataset.blockId]);
  contextMenu.innerHTML = contextMenuHtml({ canAddAfter, canPaste: !!readClip(), canEarlier: hasEarlier(clipHistory(), readClip()), phone: bp === 'mobile', tile: tileName(B(sid, blk.dataset.blockId)), alone: S(sid).blocks.length < 2, kindRow: selectKindLabel(tileName(B(sid, blk.dataset.blockId))), kindOff: kin.length < 2, convert: convertTargets(B(sid, blk.dataset.blockId)).length > 0, revert: revertable(changes.diff(), sid, blk.dataset.blockId) });
  contextMenu.hidden = false;
  atPointer(contextMenu, e.clientX, e.clientY);

  const bid = blk.dataset.blockId;
  menuKeys.opened(() => blockEl(bid)); // From the keyboard the focus goes into the menu (menu-keys.js)
}
// A right press on an empty spot of a section's grid, on desktop: the section menu there (section-menu.js), in the block
// menu's place, so its keys are the block menu's.
function openSectionMenu(e) {
  const spot = emptySpot(e, (sid) => (S(sid) && sectionEl(sid) ? measure(feEl(sid)) : null));
  if (!spot) return;
  e.preventDefault();
  closeFloating();
  const s = S(spot.sid), blocker = rowBlocker(s.blocks, spot.cell[0], bp);
  const rows = { blocker: blocker && tileName(blocker), empties: emptyRows(s.blocks, s.rows[bp], bp).length };
  const k = model.sections.indexOf(s), merge = k >= 0 && k < model.sections.length - 1; // not the last section, nor the footer's
  contextMenu.innerHTML = sectionMenuHtml({ canPaste: !!readClip(), canEarlier: hasEarlier(clipHistory(), readClip()), phone: bp !== 'desktop', rows, split: canSplit(s, spot.cell[0]), merge });
  Object.assign(contextMenu.dataset, { sid: spot.sid, cell: spot.cell.join(), x: e.clientX, y: e.clientY, typed: '' });
  contextMenu.setAttribute('aria-label', 'Section actions');
  contextMenu.hidden = false;
  atPointer(contextMenu, e.clientX, e.clientY);
}
function sectionMenuAct(act) {
  const { sid, x, y } = contextMenu.dataset, cell = contextMenu.dataset.cell.split(',').map(Number);
  contextMenu.hidden = true; arrangeMenu.hidden = true;
  if (!S(sid)) return;
  if (act === 'sm-paste') {
    if (!readClip()) return;
    const before = JSON.stringify(model);
    pasteBlocks(sid, cell);
    renderSectionDom(sid);
    commit(before, 'Pasted a block here');
  } else if (act === 'sm-place') {
    if (!readClip()) return;
    const before = JSON.stringify(model);
    pasteBlocks(sid, null, true);
    renderSectionDom(sid);
    commit(before, PLACE_STEP);
  } else if (act === 'sm-add') showAddAt({ sid, cell }, +x, +y);
  else if (act === 'sm-all') {
    const all = selectAllPick({ metaKey: true, code: 'KeyA' }, { sel: sel?.sid === sid ? sel : null, hoverSid: sid, section: S, view: bp, busy: false });
    if (all) select(all);
  } else if (act === 'sm-edit') openEditSection(sid);
  else if (act.startsWith('sm-row') || act === 'sm-rows-empty') rowsAct(sid, act, cell[0], +(contextMenu.querySelector('[data-cm="sm-row-in"]')?.dataset.n || 1));
  else if (act === 'sm-split' || act === 'sm-merge') splitAct(sid, act, cell[0]);
  else if (act === 'sm-link') copyLinkOf(sid);
}
// Copy Link to Section (section-link-copy.js), from the section menu or the Sections list's row menu.
function copyLinkOf(sid) {
  const s = S(sid), list = model.sections.includes(s) ? model.sections : model.footer;
  if (!s) return;
  copySectionLink({ s, list, all: [...model.sections, ...(model.footer || [])], page,
    setAnchor: (name) => { const before = JSON.stringify(model); s.anchor = name; renderSectionDom(sid); commit(before, `Section ${sid} anchor set to ${name}`); if (editSid === sid) renderSectionPanel(); },
    write: (text) => navigator.clipboard?.writeText(text).catch(() => {}), say: note });
  updateUi();
}
// Split Section Here and Merge with Next Section (section-split.js), one undo step each. A footer section splits within the
// footer; Merge is for the page's sections alone. A locked section, or the next one Merge would take, is held.
function splitAct(sid, act, row) {
  const list = isFooterSection(model, sid) ? model.footer : model.sections, k = list.findIndex((x) => x.id === sid), next = list[k + 1];
  if (act === 'sm-merge' && (list !== model.sections || !next)) return;
  if (list[k].locked || (act === 'sm-merge' && next.locked)) { sayHeld(); updateUi(); return; }
  const before = JSON.stringify(model);
  if (act === 'sm-split') {
    const two = splitAt(list[k], row, newId);
    if (!two) return;
    list.splice(k, 1, ...two);
  } else list.splice(k, 2, mergeNext(list[k], next));
  const gone = [sid, act === 'sm-merge' && next.id];
  if (gone.includes(sel?.sid)) sel = null;
  if (gone.includes(editSid)) editSid = null;
  hoverSid = null;
  renderAll();
  renderSectionPanel();
  commit(before, act === 'sm-split' ? `Split section ${sid} at row ${row}` : `Merged section ${next.id} into ${sid}`);
}
// Insert Row Here, Remove Row Here and Remove Empty Rows (row-insert.js) on this view's layout, one undo step each.
function rowsAct(sid, act, row, n) {
  const s = S(sid);
  if (s.locked) { sayHeld(); updateUi(); return; }
  const before = JSON.stringify(model);
  let areas, by, label;
  if (act === 'sm-row-in') { areas = insertRows(s.blocks, row, n, bp); by = n; label = n > 1 ? `Inserted ${n} rows at row ${row}` : `Inserted a row at row ${row}`; }
  else if (act === 'sm-row-out') {
    const out = removeRow(s.blocks, row, bp);
    if (out.blocker) { fail(`${tileName(out.blocker)} sits in row ${row}`); updateUi(); return; }
    areas = out.areas; by = -1; label = `Removed row ${row}`;
  } else {
    const out = removeEmptyRows(s.blocks, s.rows[bp], bp);
    areas = out.areas; by = -out.count; label = `Removed ${out.count} empty rows`;
  }
  // A locked block keeps its place (block-lock.js), so rows that would move one are not opened or closed.
  if (anyLocked(s.blocks.filter((b, i) => !same(lay(b).area, areas[i])))) { note(sayLocked()); updateUi(); return; }
  s.blocks.forEach((b, i) => { lay(b).area = areas[i]; });
  s.rows[bp] = Math.max(1, s.rows[bp] + by);
  growRows(s);
  renderSectionDom(sid);
  commit(before, label);
}
contextMenu.addEventListener('mousedown', (e) => e.preventDefault());
// Pointing at Duplicate, Paste or Paste here draws a dashed box where each copy will land, on the desktop grid (paste-ghost.js).
bindPasteGhost([toolbar, contextMenu], (el) => {
  if (bp !== 'desktop') return null;
  const act = el.dataset.tb || el.dataset.cm, clip = /paste$/.test(act) ? readClip() : null;
  const sid = act === 'sm-paste' ? contextMenu.dataset.sid : sel?.sid;
  if (!S(sid) || !sectionEl(sid)) return null;
  const pasted = (cell) => clip && pasteAreas(clip, S(sid).blocks, cell, { rows: S(sid).rows.desktop, lastLine: LAST_LINE.desktop });
  const dup = (ids) => ids.filter((id) => B(sid, id) && !parentStack(sid, id)).map((id) => dupArea(B(sid, id).layout.desktop.area, LAST_LINE.desktop));
  const areas = act === 'sm-paste' ? pasted(contextMenu.dataset.cell.split(',').map(Number))
    : act === 'paste' && el.dataset.cm ? pasted(null)
    : act === 'duplicate' && el.dataset.tb ? dup([sel.bid])
    : act === 'gduplicate' || (act === 'duplicate' && el.dataset.cm) ? dup(act === 'gduplicate' ? [sel.bid, ...(sel.more || [])] : menuIds())
    : null;
  return areas ? { fe: feEl(sid), areas } : null;
});
contextMenu.addEventListener('click', (e) => {
  const it = e.target.closest('button[data-cm]');
  if (it && !it.disabled && it.dataset.cm.startsWith('sm-')) {
    if (!toPage.open(it) && !openSubmenu(it)) sectionMenuAct(it.dataset.cm);
    else if (e.detail === 0) arrangeMenu.querySelector('[role="menuitem"]')?.focus(); // Enter opens it as ArrowRight does
    return;
  }
  if (!it || it.disabled || !sel) return;
  const act = it.dataset.cm;
  if (openSubmenu(it)) return;
  const at = contextMenu.getBoundingClientRect();
  contextMenu.hidden = true; arrangeMenu.hidden = true; subClosed();
  if (act === 'add-after') {
    const fr = frame.getBoundingClientRect(), [bid, ...more] = menuIds();
    if (more.length) select({ sid: sel.sid, bid, more });
    showAddAt({ sid: sel.sid }, at.left - fr.left, at.top - fr.top);
    return;
  }
  if (act === 'select-kind') { const ids = sameKind(S(sel.sid), sel.bid, bp, tileName); if (ids.length > 1) select({ sid: sel.sid, bid: ids[0], more: ids.slice(1) }); return; } // select-kind.js, no undo step
  if (act === 'position') { openPosition(sel.sid, menuIds()); return; }
  if (act === 'schedule') { // block-schedule.js: the picked blocks take the box's schedule, one undo step
    const sid = sel.sid, ids = menuIds();
    openScheduleBox(document, { x: at.left, y: at.top, b: B(sid, sel.bid), also: [doc], keep: (next) => {
      if (!S(sid)) return;
      const before = JSON.stringify(model);
      if (!setSchedule(ids.map((id) => B(sid, id)).filter(Boolean), next)) return;
      renderSectionDom(sid); commit(before, next ? 'Scheduled blocks' : 'Cleared schedule');
    } });
    return;
  }
  if (act === 'save-blocks') { saveBlocksAsSection(sel.sid, menuIds(), at); return; }
  if (act === 'revert-block') { revertBlockAt(sel.sid, sel.bid); return; } // block-revert.js
  if (it.hasAttribute('data-unbuilt')) { note(`${it.getAttribute('aria-label')}: not built yet`); updateUi(); return; }
  if (act === 'copy') { copyBlocks(); return; }
  if (blocksStack(act) && anyLocked(selBlocks())) { note(sayLocked()); return; }
  const before = JSON.stringify(model);
  const sid = sel.sid;
  if (act === 'paste-place') { if (!readClip()) return; pasteBlocks(sid, null, true); renderSectionDom(sid); commit(before, PLACE_STEP); return; }
  if (act === 'paste') pasteBlocks(sid);
  if (act === 'duplicate') duplicateSel(sid, menuIds());
  // The Delete key's path (block-cut.js): lock check, the note with its Undo. A right press on a group leaves one block
  // selected, so the menu's group is removed, as Arrange moves it.
  if (act === 'delete') { const ids = menuIds(); removeSel(false, { sid, bid: ids[0], more: ids.slice(1) }); return; }
  if (act === 'stack') stackBlocks();
  if (act.startsWith('z-')) arrangeIds(sid, menuIds(), act.slice(2));
  if (act === 'center-section') { if (anyLocked(menuIds().map((id) => B(sid, id)))) { note(sayLocked()); return; } centerInSection(sid, menuIds()); }
  const hid = act === 'hide-desktop' || act === 'hide-mobile' ? [sel.bid, ...(sel.more || [])] : null;
  if (hid) hideBlocks(sid, hid, act === 'hide-desktop' ? 'desktop' : 'mobile');
  renderSectionDom(sid);
  commit(before, `${it.getAttribute('aria-label')} from the block menu`);
  if (hid) hiddenFromMenu(sid, hid, act === 'hide-desktop' ? 'desktop' : 'mobile');
});
// Hide on mobile (or desktop) from the block menu says what Cmd+Alt+H says ('Hidden on mobile'), and the focus goes back to
// the block, which is still drawn in the other layout's view; hidden in this view, to the section's first block still drawn
// (scout 7 slice 11; ours).
function hiddenFromMenu(sid, ids, which) {
  const words = which === 'mobile' ? PROPS_NOTES.hide : 'Hidden on desktop';
  note(words); sayProps(words); updateUi();
  const shown = (el) => el && el.getClientRects().length;
  const to = ids.map(blockEl).find(shown) || [...(feEl(sid)?.querySelectorAll(':scope > .fe-block') || [])].find(shown);
  to?.focus({ preventScroll: true });
}

// Hide on a layout (L5, UNBUILT.json): the block leaves that layout and the selection. Hiding on
// mobile shrinks the phone rows to what the visible blocks need (the oracle went from 10 to 4 on
// demo section 2); desktop rows stay (11 stayed 11).
function hideBlocks(sid, ids, which) {
  const s = S(sid);
  for (const b of s.blocks.flatMap((o) => [o, ...(o.children || [])])) if (ids.includes(b.id)) b.layout[which].hidden = true;
  if (which === 'mobile') s.rows.mobile = Math.max(1, ...s.blocks.filter((b) => !b.layout.mobile.hidden).map((b) => b.layout.mobile.area[2] - 1));
  sel = null;
}
function unhideBlock(sid, id) {
  const b = B(sid, id);
  if (!b || !lay(b).hidden) return;
  const before = JSON.stringify(model);
  delete lay(b).hidden;
  growRows(S(sid));
  renderSectionDom(sid);
  commit(before, `Showed ${id} on ${bp}`);
  renderLayersPanel();
}

// Arrange (ARRANGE.json): to front or back, or forward or backward past every block it
// overlaps on that side; then the section's blocks are numbered 1 to n in that order (the oracle renumbered
// 1, 2, 3 after each move).
function overlaps(a, b) { return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; }
function arrange(sid, bid, how) {
  const s = S(sid), b = B(sid, bid);
  const order = [...s.blocks].sort((x, y) => lay(x).z - lay(y).z).filter((x) => x !== b);
  let at;
  const mine = [...s.blocks].sort((x, y) => lay(x).z - lay(y).z).indexOf(b);
  if (how === 'front') at = order.length;
  else if (how === 'back') at = 0;
  else {
    const all = [...s.blocks].sort((x, y) => lay(x).z - lay(y).z);
    // Past every block it overlaps in that direction: the heading overlapping the paragraph (2)
    // and the shape (3) went to 3 on the oracle.
    const range = how === 'forward' ? all.slice(mine + 1).reverse() : all.slice(0, mine);
    const hit = range.find((o) => overlaps(lay(o).area, lay(b).area));
    if (!hit) return;
    const k = order.indexOf(hit);
    at = how === 'forward' ? k + 1 : k;
  }
  order.splice(at, 0, b);
  order.forEach((x, n) => { lay(x).z = n + 1; });
}
// Arrange on a selection: a group moves whole and keeps its own order (z-keys.js groupArrange).
function arrangeIds(sid, ids, how) {
  groupArrange(S(sid).blocks, ids, how, (b) => lay(b).z).forEach((m) => (m.ids ? groupZSwap(sid, m.ids, m.how === 'forward') : arrange(sid, m.id, m.how)));
}
const arrangeMenu = $('arrange-menu');
// Copy as Markdown or HTML (block-copy-as.js): the chosen blocks to the clipboard; the page is unchanged, so no undo step.
bindCopyAs(arrangeMenu, () => ({ blocks: sel ? menuIds().map((id) => B(sel.sid, id)) : [], model }), (words) => { arrangeMenu.hidden = true; contextMenu.hidden = true; subClosed(); note(words); updateUi(); });
// The section menu's Copy to Page and Move to Page (section-menu.js); bound before Arrange's click, which a page row skips.
const toPage = bindSectionPages({ menu: contextMenu, sub: arrangeMenu, stage, current: page, section: S, newId, say: (t) => { (/^Could not /.test(t) ? fail : note)(t); updateUi(); },
  start: async (name) => (name ? pageStart(name) : demoModel()),
  removeHere: (sid) => {
    const k = model.sections.findIndex((x) => x.id === sid);
    if (k < 0) return;
    const before = JSON.stringify(model);
    model.sections.splice(k, 1);
    if (sel?.sid === sid) sel = null;
    if (editSid === sid) editSid = null;
    hoverSid = null;
    renderAll();
    renderSectionPanel();
    commit(before, `Moved ${sid} to another page`);
  } });
function openSubmenu(it) {
  const act = it.dataset.cm, earlier = act === 'paste-earlier' || act === 'sm-earlier';
  // Paste Earlier Copy, on the block menu and the section menu (which may have no block selected): the last copies.
  if (earlier && it.disabled) return false;
  if (!earlier && !sel) return false;
  const html = earlier ? earlierMenuHtml(clipHistory(), blockWords)
    : act === 'arrange' ? arrangeMenuHtml(arrangeEnds(S(sel.sid).blocks, menuIds(), (o) => lay(o).z))
      : act === 'copy-props' ? copyPropsMenuHtml({ hasAnimations: animRows().length > 0, hasDesign: takesDesign(B(sel.sid, sel.bid)) })
        : act === 'copy-as' ? copyAsRows(menuIds().map((id) => B(sel.sid, id)), model)
        : act === 'paste-props' ? pastePropsMenuHtml({ canTransforms: !!transformClip, canAnimations: !!animClip, canDesign: !!designClip })
          : act === 'convert' ? convertMenuHtml(convertTargets(B(sel.sid, sel.bid))) || null : null;
  if (!html) return false;
  arrangeMenu.classList.toggle('cm-props', !earlier && act !== 'arrange');
  arrangeMenu.classList.toggle('cm-earlier', earlier);
  arrangeMenu.innerHTML = html;
  arrangeMenu.setAttribute('aria-label', it.getAttribute('aria-label'));
  const r = it.getBoundingClientRect(), st = stage.getBoundingClientRect();
  arrangeMenu.style.left = `${r.right - st.left + 4}px`;
  arrangeMenu.style.top = `${r.top - st.top}px`;
  arrangeMenu.hidden = false;
  // The row whose submenu is open stays lit while the pointer is on the submenu (CAP-U11LIT.json).
  subClosed();
  it.classList.add('is-sub');
  it.setAttribute('aria-expanded', 'true');
  return true;
}
// No row's submenu is open: the row is no longer lit, and says so (aria-expanded).
function subClosed() {
  contextMenu.querySelectorAll('.is-sub').forEach((x) => { x.classList.remove('is-sub'); x.setAttribute('aria-expanded', 'false'); });
}
// A hover opens a row's submenu, as on the oracle.
contextMenu.addEventListener('mouseover', (e) => {
  const it = e.target.closest('button[data-cm]');
  if (!it) return;
  // The section menu's rows: Copy and Move to Page open their pages, the others close them (section-menu.js).
  if (it.dataset.cm.startsWith('sm-') ? toPage.open(it) || openSubmenu(it) : !sel || (!it.disabled && openSubmenu(it))) return;
  arrangeMenu.hidden = true;
  subClosed();
});
arrangeMenu.addEventListener('mousedown', (e) => e.preventDefault());
arrangeMenu.addEventListener('click', (e) => {
  const it = e.target.closest('button[data-cm]');
  if (it?.dataset.cm === 'pe-pick') { pasteEarlier(+it.dataset.n); return; }
  if (!it || it.disabled || !sel) return;
  arrangeMenu.hidden = true; contextMenu.hidden = true; subClosed();
  const act = it.dataset.cm;
  if (it.hasAttribute('data-unbuilt')) { note(`${it.getAttribute('aria-label')}: not built yet`); updateUi(); return; }
  if (act.startsWith('convert-')) { convertSel(act.slice(8)); return; }
  if (act === 'pcopy-transforms') { copyTransforms(); return; }
  if (act === 'pcopy-animations') { animClip = JSON.parse(JSON.stringify(animRows())); transformClip = null; designClip = null; return; }
  // One clip, as the others: copying Design drops copied Transforms and Animations (design-clip.js).
  if (act === 'pcopy-design') { designClip = copyDesign(B(sel.sid, sel.bid)); transformClip = null; animClip = null; return; }
  if (act === 'ppaste-design') { pasteDesignOn(sel.sid, [sel.bid], 'from the block menu'); return; }
  // Paste goes to the block the menu opened on, not to the rest of a group.
  if (act === 'ppaste-animations' || act === 'preplace-animations') {
    const clip = JSON.parse(JSON.stringify(animClip));
    animEdit(`${it.getAttribute('aria-label')} from the block menu`, (l) => { if (act === 'preplace-animations') l.length = 0; l.push(...clip); });
    return;
  }
  const before = JSON.stringify(model);
  if (act === 'ppaste-transforms') pasteTransforms(sel.sid, [sel.bid]);
  else arrangeIds(sel.sid, menuIds(), act.slice(2));
  renderSectionDom(sel.sid);
  commit(before, `${it.getAttribute('aria-label')} from the block menu`);
});
// Convert to (convert-block.js): the block the menu opened on becomes a block of kind `to` in its place, selected, one undo step.
function convertSel(to) {
  const sid = sel.sid, b = B(sid, sel.bid), s = S(sid);
  if (!b || !convertTargets(b).includes(to)) return;
  if (anyLocked([b])) { note(sayLocked()); updateUi(); return; }
  const before = JSON.stringify(model), id = `${to.toLowerCase()}-${Date.now().toString(36)}`;
  const list = parentStack(sid, b.id)?.children || s.blocks;
  list.splice(list.indexOf(b), 1, convert(b, to, id));
  for (const v of ['desktop', 'mobile']) s.rows[v] = Math.max(s.rows[v], ...s.blocks.map((o) => o.layout[v].area[2] - 1));
  sel = { sid, bid: id };
  renderSectionDom(sid);
  commit(before, `Converted to ${to}`);
}
// The block menu's keys: the rule is in menu-keys.js.
// Cmd+right press where blocks overlap: a list of every block under the pointer to pick from (pick-under.js, ours).
const pickList = bindPickList({ menu: contextMenu, ring: setHover, place: atPointer, close: closeFloating, pick: (sid, bid) => { if (B(sid, bid)) select({ sid, bid }); },
  under: (e) => {
    const sid = e.target.closest?.('section')?.dataset.sectionId, s = sid && S(sid);
    if (!s || !sectionEl(sid)) return null;
    const ids = blocksUnder({ els: e.target.ownerDocument.elementsFromPoint(e.clientX, e.clientY), fe: feEl(sid), blocks: s.blocks, lay });
    return { sid, rows: ids.map((id) => { const b = B(sid, id); return { id, type: tileName(b), words: b.layerName || (b.type === 'text' ? blockWords(b) : '') }; }) };
  } });
const menuKeys = blockMenuKeys({ menu: contextMenu, sub: arrangeMenu, openSub: (it) => !it.disabled && (toPage.open(it) || openSubmenu(it)) });

function onHover(e) {
  if (document.body.classList.contains('is-preview')) return;
  if (gesture && gesture.type !== 'pending') return;
  setHover(e.target.closest?.('.fluid-engine.is-editing > .fe-block')?.dataset.blockId || null);
  onHoverSection(e);
}
// A scroll with the pointer still sends no pointermove, but a new section under it takes the chrome (CAP-U9FADE4.json): the browser's pointerover says so.
function onHoverSection(e) {
  if (document.body.classList.contains('is-preview') || (gesture && gesture.type !== 'pending')) return;
  const secEl = e.target.closest?.('section.page-section[data-section-id]');
  const sid = secEl && S(secEl.dataset.sectionId) && sectionEditable(model, secEl.dataset.sectionId) ? secEl.dataset.sectionId : null;
  if (sid && sid !== hoverSid) { hoverSid = sid; placeChrome(); }
}

// ---------- top bar ----------
// The mouse on the bar has left every section; on the canvas's white sides it has not (SECTIONBAR.json, fade).
document.querySelector('.bar').addEventListener('pointerenter', () => { if (hoverSid) { hoverSid = null; placeChrome(); } });
// A press on the editor's own controls ends the keys' way into the text, Write and Undo aside.
document.addEventListener('click', (e) => {
  if (!editing?.soft || e.target.closest?.('#undo, [data-tb="write"]')) return;
  finishTextEdit();
  // The other view lets the block go, and so does Preview: a Text left by Escape is not given back on leaving it
  // (CAP-ESC2.json "the phone and back", "Preview and back").
  if (e.target.closest?.('#bp-desktop, #bp-mobile, #preview')) select(null);
}, true);
const undoButton = $('undo'), redoButton = $('redo');
undoButton.addEventListener('click', (e) => {
  const skip = !!undoClosedLink && e.detail > 0 && undoClosedLink === undoStepNow(); undoClosedLink = null; if (skip) { updateUi(); return; }
  const hadFocus = e.detail === 0 && document.activeElement === undoButton;
  undo(true);
  // A last Undo disables this button (scout 11's slice 6: the focus fell to <body>). As Redo below: keep any focus the
  // step already restored, else the selected block, else Redo, now on.
  const lost = () => [undoButton, document.body].includes(document.activeElement);
  if (!hadFocus || !undoButton.disabled || !lost()) return;
  const block = sel && blockEl(sel.bid);
  if (block?.getClientRects().length) block.focus({ preventScroll: true });
  if (lost()) redoButton.focus({ preventScroll: true });
});
redoButton.addEventListener('click', (e) => {
  const hadFocus = e.detail === 0 && document.activeElement === redoButton;
  redo();
  // A last Redo disables this button. Keep any focus that the step already restored.
  const lost = () => [redoButton, document.body].includes(document.activeElement);
  if (!hadFocus || !redoButton.disabled || !lost()) return;
  const block = sel && blockEl(sel.bid);
  if (block?.getClientRects().length) block.focus({ preventScroll: true });
  if (lost()) undoButton.focus({ preventScroll: true });
});
// Undo, Redo and their lists name a step in plain words (step-words.js), and the section it happened in when that is not
// the one in view (step-where.js).
showStepsAs((label) => label && `${stepWords(label, model)}${placeWords(stepSections(label, model), model, doc ? viewSection(model.sections, sectionEl, frame.contentWindow) : null)}`);
// A model drawn in the canvas for a moment, the model and the selection put back before anything else runs; renderAll() draws
// the page again (the earlier-saves menu and the Undo and Redo history rows pointed at: save-versions.js, step-preview.js).
const drawModel = (m) => { const keep = model, kept = sel; model = structuredClone(m); try { doc.getElementById('page').innerHTML = renderPage(model) || EMPTY_PAGE_HTML; releaseRaw(doc); fitHeader(); for (const s of model.sections) decorate(s.id); } finally { model = keep; sel = kept; } };
// The history's This block switch shows while one block is selected (not a group): its steps alone (history-block.js).
const historyBlock = () => { const b = sel && !sel.more?.length && S(sel.sid) && B(sel.sid, sel.bid); return b ? { bid: b.id, name: b.layerName || tileName(b) } : null; };
const stepPeek = stepPreview({ preview: drawModel, unpreview: () => renderAll(), current: () => model, win: () => frame.contentWindow, sectionEl, canvas: stage });
// A right press on Undo lists the last steps by name; a pick undoes back to it, each step as one press would (step-labels.js).
// Not in Preview, nor with a text edit open: its typing is a step the list does not show.
// A mark (Cmd+Alt+S) shows above its step, and the Marks submenu undoes back to one in one pick (history-marks.js).
undoHistoryMenu({ block: historyBlock, button: $('undo'), stack: undoStack, kept: () => keptBelow, peek: stepPeek, off: () => !!editing || !!gesture || document.body.classList.contains('is-preview'),
  marks: () => markRows(undoStack, JSON.stringify(model)),
  undoSteps: (n) => { undoClosedLink = null; for (let i = 0; i < n && undoStack.length; i++) undo(true, true); updateUi(); } });
// Redo's the same: its list runs from the next step Redo would bring back; a pick redoes up to that one.
undoHistoryMenu({ block: historyBlock, side: 'redo', button: $('redo'), stack: redoStack, peek: stepPeek, off: () => !!editing || !!gesture || document.body.classList.contains('is-preview'),
  undoSteps: (n) => { for (let i = 0; i < n && redoStack.length; i++) redo(true); updateUi(); } });
bindMarks({ frame, button: $('undo'), off: () => !!editing || !!gesture || document.body.classList.contains('is-preview'), has: () => undoStack.length > 0,
  page: () => JSON.stringify(model), live: () => [...undoStack, ...redoStack], kept: () => { keepSteps(); note('Marked this step'); } });
// Alt+Shift+T tidies the selected block's section, or the one under the pointer, in one undo step (tidy-section.js).
bindTidy({ frame, off: () => !!editing || !!gesture || document.body.classList.contains('is-preview'), sid: () => sel?.sid || (hoverBid && blockEl(hoverBid)?.closest('section')?.dataset.sectionId) || null,
  run: (sid) => { const s = S(sid); if (!s) return null; if (s.locked) { sayHeld(); return null; } normalize(sid); const before = JSON.stringify(model), m = measure(feEl(sid));
    const t = tidy(s.blocks, bp, (b) => contentRows(b, m), (b) => !!b.locked); s.blocks.forEach((b, i) => { lay(b).area = t.areas[i]; }); growRows(s); renderSectionDom(sid); commit(before, t.note); return t.note; } });
function isDirty() { return JSON.stringify(model) !== savedJson || !!(editing && !editing.atMark && editing.ce.innerHTML !== B(editing.sid, editing.bid).html); } guardLeave(window, isDirty); // leave-guard.js
// Save's path, for the button and for Autosave: true when the page is kept.
// The page as it was when Save was pressed is what is kept, though the pictures are written first.
async function savePage(write, signal) {
  if (editing) finishTextEdit(); // The words still in the edit go in, as with Exit
  const json = JSON.stringify(model), key = keyFor(page);
  const drafts = draftForSave(key, savedJson, json, () => JSON.stringify(model), window, savedBaseline);
  const ownsSave = () => !signal?.aborted && drafts.ownsSave();
  let pageKept = false;
  const afterWrite = (reclaimed) => {
    savedJson = json;
    savedBaseline = draftBaseline(window, key);
    pageKept = true;
    return drafts.finish(reclaimed);
  };
  let kept = await persist(json, write, afterWrite, drafts, ownsSave);
  while (kept === 'full') {
    // Picture storage can report quota without reaching the guarded page write.
    if (!ownsSave()) { updateUi(); return false; }
    const dropped = await drafts.guardQuotaRetry(() => signal?.aborted ? null : dropOldestVersion(key));
    if (dropped === null) { updateUi(); return false; }
    if (!dropped) break;
    kept = await persist(json, write, afterWrite, drafts, ownsSave);
  }
  if (signal?.aborted) return false;
  if (pageKept) {
    // Another Save can take over while draft recovery is waiting on IndexedDB.
    const published = await drafts.publish(() => {
      const snapshot = JSON.parse(json);
      keepSiteFooter(snapshot); // every page draws this footer from now on (site-footer.js)
      keepSiteAnnouncement(snapshot); // and this Announcement Bar (announcement-bar.js)
      keepSiteHeaderFixed(snapshot); // and the header's Fixed Position (header-fixed.js)
      keepSitePromo(snapshot); // and this Promotional Pop-up (promo-popup.js)
      keepSiteInfo(snapshot); // and this Mobile Information Bar (info-bar.js)
      keepSiteCode(snapshot); // and Code Injection's Site Header and Footer (code-injection.js)
      keepVersion(key, json); // the save menu lists it (save-versions.js)
      return true;
    });
    if (!published) { updateUi(); return false; }
    note(kept === 'ok' ? 'Saved to this browser' : 'Page saved. Draft recovery could not be updated.');
  } else if (kept !== 'changed') {
    fail(kept === 'full' ? "This browser's storage is full: Download page file in Export keeps this page" : 'Save failed: storage is blocked');
  }
  updateUi();
  return kept === 'ok';
}
// Open theirs (save-conflict.js): the page another tab saved, as one undo step, so Cmd+Z brings this tab's work back; it is
// the saved page now. The steps kept for a reload go, as when another tab's Save opens on a reload (undo-keep.js).
async function openTheirs(raw, signal) {
  const stored = load(raw);
  if (!stored?.sections) return false;
  const theirsBaseline = draftBaseline(window, keyFor(page));
  if (theirsBaseline.raw !== raw) return false;
  const theirs = withSiteCode(withSiteHeaderFixed(withSiteInfo(withSitePromo(withSiteAnnouncement(withSiteFooter((await fillPictures(stored)) ?? startModel())), page))));
  if (signal?.aborted) return false;
  if (editing) finishTextEdit();
  closeFloating(); closeSectionPanel();
  const before = JSON.stringify(model), label = 'Opened the page saved in another tab';
  select(null); model = theirs; ruleForget(); renderAll();
  const clearing = clearDraft(keyFor(page), savedJson, window, savedBaseline, theirsBaseline);
  savedJson = JSON.stringify(model);
  savedBaseline = theirsBaseline;
  if (savedJson !== before) { pushStep(undoStack, before, label); redoStack.length = 0; }
  keepUndo(keyFor(page), () => ({ modelJson: savedJson, stack: [], redo: [] }));
  note(label); updateUi();
  await clearing;
  return true;
}
saveConflict = bindSaveConflict({ win: window, key: keyFor(page), save: savePage, open: openTheirs, started: openedSave,
  draftForLease: () => {
    if (editing) finishTextEdit();
    const readModel = () => JSON.stringify(model);
    return draftForSave(keyFor(page), savedJson, readModel(), readModel);
  },
  status: () => updateUi(), back: $('save'), unavailable: () => { fail('Save failed: this browser could not lock page storage'); updateUi(); } });
// Save by hand: Cancel and Open theirs keep nothing, so Autosave's mark is left as it was.
const saveAsked = async () => { const kept = await saveConflict.save(); if (kept !== null) autoSave.saved(kept); return kept; };
$('save').addEventListener('click', saveAsked);
// Autosave waits while another tab's Save is unanswered: only Save asks.
autoSave = bindAutoSave({ toggle: $('autosave'), saveButton: $('save'), save: () => saveConflict.save({ automatic: true }), dirty: isDirty,
  saving: saveConflict.pending, busy: () => !!editing || !!gesture || document.body.classList.contains('is-preview') || saveConflict.stale() }); // auto-save.js
// Exit (Y3, parity/findings/EXIT.json): with unsaved changes the oracle asks "Exit Without
// Saving?" with Save and Exit and no Cancel; Escape closes the question and keeps editing.
// Exit discards the changes. Ours then opens the published page with the saved model.
// A page pick in the Pages menu leaves for that page. A page file uses the same question and Save, then swaps the model.
let leaveTo = null, openedBy = 'exit', openAfterChoice = null;
const publishedHref = page ? `page.html?page=${page}&saved` : 'page.html?saved';
const leave = () => { location.href = leaveTo ?? publishedHref; };
function showExitDialog(on) {
  const opening = !!openAfterChoice;
  $('exit-dialog').hidden = $('exit-overlay').hidden = !on;
  if (on) {
    $('exit-dialog').toggleAttribute('data-opening-file', opening);
    $('exit-title').textContent = opening ? 'Open page file?' : 'Exit Without Saving?';
    $('exit-body').textContent = opening ? 'Save your changes first, or open the file and use Undo to get back to your edits.' : 'Any unsaved changes will be discarded when you exit.';
    $('exit-cancel').hidden = !opening;
    $('exit-save').textContent = opening ? 'Save and open' : 'Save';
    $('exit-discard').textContent = opening ? 'Open without saving' : 'Exit';
    $('exit-save').focus();
    return;
  }
  openAfterChoice = null;
  if (opening) { $('pages-toggle').focus(); return; }
  const back = { exit: $('exit'), 'pages-toggle': $('pages-toggle'), 'preview-host': stage }, to = back[exitBack({ via: openedBy, has: (n) => !!back[n]?.getClientRects().length })];
  to.focus(); if (document.activeElement !== to) $('exit').focus();
}
$('exit').addEventListener('click', () => {
  openAfterChoice = null; leaveTo = null; openedBy = 'exit';
  if (editing) finishTextEdit();
  if (JSON.stringify(model) === savedJson) return leave();
  showExitDialog(true);
});
$('exit-overlay').addEventListener('click', () => showExitDialog(false));
$('exit-cancel').addEventListener('click', () => showExitDialog(false));
function goPage(href, via = 'pages') {
  openAfterChoice = null; leaveTo = href; openedBy = via;
  if (editing) finishTextEdit();
  if (JSON.stringify(model) === savedJson) return leave();
  showExitDialog(true);
}
// A link pressed on the canvas in Preview does what the published page would (preview-links.js; ours).
const previewLinks = bindPreviewLinks({ host: stage, current: () => page, open: (name) => goPage(pageHref(name), 'preview') });
// Code Injection (code-injection.js): the three boxes, coloured as an HTML Code block is; Save is one undo step.
const openCode = () => openCodeInjection({ back: $('pages-toggle'), read: () => model.codeInjection, paint: paintCode, save: (next) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); model.codeInjection = next; commit(before, 'Changed code injection'); } });
bindPageList($('pages-toggle'), $('page-list'), { current: page, go: goPage, title: { read: pageTitle, rename: renameTitle }, openFile: (options) => pageFile.pick(options), exporter: () => exportDialog.open({ from: $('pages-toggle') }), code: openCode, headerFixed: () => model.header && openHeaderFixed({ back: $('pages-toggle'), read: () => model.header.fixed, save: (next) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); model.header = { ...model.header, fixed: next }; commit(before, 'Changed header position'); } }), announce: () => openAnnouncementBar({ back: $('pages-toggle'), read: () => model.announcement || {}, save: (next) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); model.announcement = next; commit(before, 'Changed announcement bar'); } }), cookies: () => openCookieBanner({ back: $('pages-toggle'), read: () => model.cookieBanner || {}, save: (next) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); model.cookieBanner = next; commit(before, 'Changed cookie banner'); } }), promo: () => openPromoPopup({ back: $('pages-toggle'), read: () => model.promoPopup || {}, save: (next) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); model.promoPopup = { ...next, page: page || '' }; commit(before, 'Changed promotional pop-up'); } }), info: () => openInfoBar({ back: $('pages-toggle'), read: () => model.infoBar, seed: infoSeed(model), save: (next) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); model.infoBar = next; commit(before, 'Changed mobile information bar'); } }), blank: () => ({ version: 1, header: demoModel().header, sections: [blankSection(`section-${Date.now().toString(36)}`)] }), copy: () => structuredClone(model), starters: { list: starterListHtml, model: (kind) => starterModel(kind, newId), keep: (name, m) => keepOwnStarter(name, m), remove: (kind) => removeOwnStarter(kind) }, settings: () => openPageSettings({ back: $('pages-toggle'), read: () => ({ title: pageTitle(), seoTitle: model.seoTitle || '', site: model.header?.title || '', description: model.description || '', auto: pageDescription({ ...model, description: '' }), address: `${location.host}/${page || ''}`, pictures: pagePictures(model), social: model.socialImage || '', hideFromSearch: !!model.hideFromSearch, lang: pageLang(model), listen: !!model.listen, readingTime: !!model.readingTime, timeZone: siteZone(model.siteStyles), stats: readingStats(model) }),
  save: ({ title, seoTitle, description, socialImage, hideFromSearch, lang, listen, readingTime, timeZone }) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); model.title = title; if (seoTitle) model.seoTitle = seoTitle; else delete model.seoTitle; if (description) model.description = description; else delete model.description; if (socialImage) model.socialImage = socialImage; else delete model.socialImage; if (hideFromSearch) model.hideFromSearch = true; else delete model.hideFromSearch; if (lang && lang !== 'en') model.lang = lang; else delete model.lang; if (listen) model.listen = true; else delete model.listen; if (readingTime) model.readingTime = true; else delete model.readingTime; if (timeZone !== siteZone(model.siteStyles)) { const st = { ...(model.siteStyles || {}) }; if (timeZone) st.timeZone = timeZone; else delete st.timeZone; model.siteStyles = st; } commit(before, 'Changed page settings'); renderAll(); showPageName(); } }) }); // page-list.js, page-settings.js
$('exit-save').addEventListener('click', async () => {
  const next = openAfterChoice || leave;
  showExitDialog(false);
  const kept = $('save').disabled || (await saveAsked());
  if (kept && JSON.stringify(model) === savedJson) next(); // Open theirs stays
});
// A right press on Save lists the last saves by time; a pick puts that page on the canvas as one undo step, Save then on (save-versions.js).
// A row pointed at draws its page in the canvas for a moment, the model and the selection put back before anything else runs.
savesMenu({ button: $('save'), key: keyFor(page), off: () => !!editing || !!gesture || document.body.classList.contains('is-preview'), current: () => model, canvas: stage, told: note,
  preview: drawModel,
  unpreview: () => renderAll(),
  restore: (m, at) => {
    const before = JSON.stringify(model), label = `Went back to the save of ${clockOf(at)}`;
    if (JSON.stringify(m) === before) { note('That save is the page already'); updateUi(); return; }
    select(null); model = m; ruleForget(); renderAll();
    pushStep(undoStack, before, label); redoStack.length = 0;
    keepDraft(keyFor(page), JSON.stringify(model), savedJson, window, savedBaseline); keepSteps(); // draft-keep.js, undo-keep.js
    note(label); updateUi();
  } });
$('exit-discard').addEventListener('click', async () => {
  if (openAfterChoice) { const next = openAfterChoice; showExitDialog(false); next(); return; }
  model = JSON.parse(savedJson); await clearDraft(keyFor(page), savedJson, window, savedBaseline); leave();
});
// The question is modal: no key reaches the editor or its panels behind it. Escape closes only the question,
// Tab and Shift+Tab go round the available buttons. Enter and Space press the focused one.
window.addEventListener('keydown', (e) => {
  if ($('exit-dialog').hidden) return;
  e.stopPropagation();
  const all = [$('exit-cancel'), $('exit-save'), $('exit-discard')].filter((b) => !b.hidden), at = all.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); showExitDialog(false); return; }
  if (e.key === 'Tab') { if (at < 0 || (e.shiftKey ? at === 0 : at === all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); } return; }
  if ((e.key === 'Enter' || e.key === ' ') && at >= 0) return;
  if (e.metaKey || e.ctrlKey || e.key.startsWith('Arrow') || e.key === 'Backspace' || e.key === 'Delete' || e.key === 'Enter' || e.key === ' ') e.preventDefault();
}, true);

// The bar's tooltips (parity/findings/TOPBAR.json, tips): centered under the control, kept 11px from
// the left and 22px from the right, with no delay and no fade. Icon buttons sit 11.5px above theirs.
const barTip = $('bar-tip');
function showBarTip(btn) {
  if (btn.disabled && !(btn.id === 'save' && btn.dataset.tip.startsWith('Saved automatically'))) return; // Autosave's time shows on a clean Save (auto-save.js)
  if (btn.id === 'view-toggle' && btn.getAttribute('aria-expanded') === 'true') return; // no tip over the View menu it opened (view-menu.js)
  const preview = document.body.classList.contains('is-preview');
  const closing = preview && btn.id === 'preview';
  const keys = closing ? '' : btn.dataset.tipKeys;
  barTip.replaceChildren(closing ? 'Close' : btn.dataset.tip);
  barTip.classList.toggle('is-above', btn.hasAttribute('data-tip-above'));
  for (const k of keys ? keys.split(' ') : []) { const el = document.createElement('kbd'); el.textContent = k; barTip.append(el); }
  barTip.hidden = false;
  const q = btn.getBoundingClientRect();
  const w = barTip.getBoundingClientRect().width;
  barTip.style.left = `${Math.max(11, Math.min(q.left + q.width / 2 - w / 2, window.innerWidth - 22 - w))}px`;
  barTip.style.top = `${q.bottom + (btn.closest('#block-toolbar, #block-panel') ? 11 : btn.classList.contains('tb-icon') ? 11.5 : 6.5)}px`;
  // In the View menu (view-menu.js, ours) a tip under a row would hide the next one: it goes right of the menu, beside the row, kept 22px from the edge.
  if (btn.closest('.view-pop')) { barTip.style.left = `${Math.max(11, Math.min(btn.closest('.view-pop').getBoundingClientRect().right + 8, window.innerWidth - 22 - w))}px`; barTip.style.top = `${q.top + q.height / 2 - barTip.getBoundingClientRect().height / 2}px`; }
  // Newsletter's Form Name tip wraps at 288px and sits 11px above its ? (CAP-T12NLPOST.json, tip).
  if (btn.hasAttribute('data-tip-above')) barTip.style.top = `${q.top - 11 - barTip.getBoundingClientRect().height}px`;
}
// The block toolbar's tips (parity/findings/TOOLBARS.json tips): not on an unavailable button. They
// appear about 517 ms after the pointer gets on the button, by the page's own clock, at full opacity with no fade (CAP-U4TIPS.json).
let tbTipBtn = null, tbTipTimer = 0;
function setTbTip(btn) {
  clearTimeout(tbTipTimer);
  barTip.hidden = true;
  tbTipBtn = btn;
  if (btn && !btn.classList.contains('is-off')) tbTipTimer = setTimeout(() => showBarTip(btn), 500);
}
// No tip on the button whose menu is open (parity/findings/S3.json).
// An option's menu button has its tip too (FORMFIELDS.json, followUp.menu).
blockPanel.addEventListener('pointerover', (e) => { const btn = e.target.closest('[data-tip]'); if (btn) showBarTip(btn); });
blockPanel.addEventListener('pointerout', (e) => { if (e.target.closest('[data-tip]')) barTip.hidden = true; });
blockPanel.addEventListener('pointerdown', (e) => { if (e.target.closest('[data-tip]:not([data-tip-above])')) barTip.hidden = true; }); // the Form Name tip stays on a press
toolbar.addEventListener('pointerover', (e) => { let btn = e.target.closest('button[data-tip]'); if (btn?.classList.contains('tb-open') && !btn.closest('.tb-vmenu')) btn = null; if (btn !== tbTipBtn) setTbTip(btn); });
toolbar.addEventListener('pointerleave', () => setTbTip(null));
// A pick redraws the toolbar and keeps the tip; a block that goes takes the tip with it.
new MutationObserver(() => {
  if (!tbTipBtn) return;
  const same = toolbar.hidden ? null : toolbar.querySelector(`[data-tb="${tbTipBtn.dataset.tb}"]`);
  if (same) tbTipBtn = same; else setTbTip(null);
}).observe(toolbar, { childList: true, attributes: true, attributeFilter: ['hidden'] });
for (const btn of document.querySelectorAll('.bar [data-tip]')) {
  btn.addEventListener('pointerenter', () => showBarTip(btn));
  btn.addEventListener('pointerleave', () => { barTip.hidden = true; });
}
// The View menu (view-menu.js): our own switches in one popover after Redo, so nothing of ours crosses the page name.
bindViewMenu({ toggle: $('view-toggle'), pop: $('view-pop'), frame });
bindBarFit($('top-bar')); // and the bar fits its window: the name's room, or stacked (bar-fit.js)
$('view-toggle').addEventListener('click', () => { barTip.hidden = true; });
document.addEventListener('keydown', onBarKey);
frameBarKeys();
function onBarKey(e) {
  if (!(e.metaKey || e.ctrlKey)) return;
  if (e.code === 'KeyS' && !e.shiftKey && !e.altKey) { e.preventDefault(); if (editing) finishTextEdit(); if (!$('save').disabled) $('save').click(); }
  if (e.code === 'KeyP' && !e.shiftKey && !e.altKey && !e.defaultPrevented && document.body.classList.contains('is-preview')) {
    e.preventDefault();
    if (!e.repeat) $('print-page').click();
  }
  if (e.code === 'KeyP' && e.shiftKey && !e.altKey) { e.preventDefault(); if (siteStyles.hidden) $('preview').click(); } // Site Styles hides Preview
}
function frameBarKeys() {
  frame.addEventListener('load', () => frame.contentDocument.addEventListener('keydown', onBarKey));
  frame.contentDocument?.addEventListener('keydown', onBarKey);
}
// The open page goes, as one undo step, for its start (Reset demo: an imported page goes back to its import) or an opened
// page file (page-file.js).
function replacePage(next, label, keepLayout = false) {
  if (editing) finishTextEdit(); // else its close writes the typed text into the demo block with the same id
  closeFloating(); closeSectionPanel();
  const previous = model, selection = sel, before = JSON.stringify(previous);
  model = next;
  ruleForget();
  sel = null;
  try { renderAll(); }
  catch (error) {
    model = previous; sel = selection;
    ruleForget(); renderAll();
    throw error;
  }
  askedAbout.clear(); // another page: its author has not been asked
  commit(before, label, false, keepLayout ? JSON.stringify(next) : before);
}
$('reset').addEventListener('click', () => replacePage(startModel(), page ? 'Reset to the imported page' : 'Reset to the demo page'));
const readForExport = () => { if (editing) finishTextEdit(); return model; };
const exportResult = bindExportResult();
const pageFile = bindPageFile({
  read: readForExport,
  told: (t) => { note(t); updateUi(); },
  report: exportResult,
  replace: (next, opened, failed) => {
    if (!$('exit-dialog').hidden) return;
    const apply = () => {
      try { replacePage(next, 'Opened a page file', true); }
      catch { failed(); return; }
      document.querySelector('.page-name').focus({ preventScroll: true });
      opened();
    };
    if (!isDirty()) { apply(); return; }
    if (editing) finishTextEdit();
    openAfterChoice = apply;
    showExitDialog(true);
  },
});
// Before a byte is written: broken site links, missing anchors and lost pictures, with Export anyway, Cancel and Show (export-check.js).
// include: the made pages a whole-site export takes though not yet published (the Export dialog's Publish and include).
const exportCheck = (only, back, wholeSite = false, include = []) => checkBeforeExport({ models: siteModels(page, model, undefined, include), current: page, open: model, only, wholeSite, include, back, read: (src) => fetch(src).then((r) => r.blob()),
  show: (r) => { if ((r.name ?? null) === (page ?? null)) showProblem(r); else { handShow(r); goPage(pageHref(r.name)); } } });
// Show: the block selected with its panel open, or the section's own panel for its background.
function showProblem(r) {
  if (!S(r.sid)) return;
  if (!r.bid) { openEditSection(r.sid); return; }
  const b = B(r.sid, r.bid);
  if (!b) return;
  select({ sid: r.sid, bid: r.bid });
  if (blockEl(r.bid) && keepSectionInView(blockEl(r.bid), frame.contentWindow)) placeChrome();
  placeToolbar(); openEdit(b);
}
// Export HTML: the page as <page title>.html, after the export check (export-check.js); null when the check stops it.
// Returns { name, text }, text the editor's note. The developer menu's Export HTML and the Export dialog both save it.
// start(): the Export dialog's working status, once the check has let the export go ahead.
async function writePageHtml(back, start) {
  if (editing) finishTextEdit(); // The words still in the edit go in the file
  if (!(await exportCheck([page], back))) return null;
  start?.();
  const css = await (await fetch('src/site.css')).text();
  // An uploaded video goes in the file as a data: address; one the tab no longer holds is left out and named (export-media.js).
  const { model: media, left } = await embedMedia(model, (src) => fetch(src).then((r) => r.blob()));
  // A data: picture over 2400 px wide or 600 KB goes in the file redrawn smaller; the page keeps the original (export-shrink.js).
  const { model: out, ...shrunk } = await shrinkPictures(media, canvasRedraw);
  // The font service's stylesheets and files go in the file as data: @font-face rules; one that cannot be fetched stays a link (export-fonts.js).
  const { name, text } = exportHtmlFile(out, css, page);
  const fonts = await embedFonts(text, fetch);
  const saved = saveFile(fonts.html, name, 'text/html');
  const more = left.length ? `${left.length} video${left.length === 1 ? '' : 's'} could not go in the file: upload ${left.length === 1 ? 'it' : 'them'} again.` : '';
  return { name: saved, text: `Exported ${saved}${shrinkNote(shrunk)}${fontsNote(fonts)}${leftOutNote(left)}`, more };
}
// Export Markdown: the page's words and pictures as <page title>.md; what it cannot hold is named (export-markdown.js).
function writePageMarkdown() {
  if (editing) finishTextEdit();
  const left = [], name = saveFile(pageMarkdown(model, left), fileName(model.title, 'md'), 'text/markdown');
  return { name, text: markdownNote(name, left), more: left.length ? `Left out: ${left.join(', ')}.` : '' };
}
$('export').addEventListener('click', async () => {
  const got = await writePageHtml($('export'));
  if (!got) return;
  note(got.text);
  updateUi();
});
$('export-md').addEventListener('click', () => { note(writePageMarkdown().text); updateUi(); });
// Export HTML with pictures (.zip): the page's data: pictures as files in an images folder beside it (export-pictures.js).
$('export-zip').addEventListener('click', async () => {
  if (editing) finishTextEdit();
  if (!(await exportCheck([page], $('export-zip')))) return;
  const css = await (await fetch('src/site.css')).text();
  const { model: out, left } = await embedMedia(model, (src) => fetch(src).then((r) => r.blob()));
  out.phoneCopies = await phoneCopies(out, canvasRedraw); // a picture wider than 1200 px gets a -1200 copy beside it (export-srcset.js)
  const files = exportFiles(out, css, page), fonts = await embedFonts(files[0].text, fetch);
  files[0].text = fonts.html;
  const pics = files.filter((f) => f.name.startsWith('images/') && !f.phone).length;
  note(`Exported ${saveFile(zipFiles(files), fileName(model.title, 'zip'), 'application/zip')} with ${pics} picture${pics === 1 ? '' : 's'}${shrinkNote({ phones: files.length - 1 - pics })}${fontsNote(fonts)}${leftOutNote(left)}`);
  updateUi();
});
bindExportSite({ read: () => { if (editing) finishTextEdit(); return model; }, current: page, told: (t) => { note(t); updateUi(); }, check: (only, back) => exportCheck(only, back, true) }); // export-site.js
// The Export dialog (export-dialog.js): the Pages menu's Export… row and Find an action open it; it writes as the
// developer menu's buttons do, then shows what it saved at the bottom of the window. Publish and include hands the made
// pages not yet published as include: the check and the zip take them, and they are marked Published once it is saved.
// When the zip takes the open page, made here, with unsaved changes, it is saved first (Save's path, so another tab's
// save still asks), so the zip, the Published mark and a reload show one version; a save that does not go through stops
// the export before a byte is written or a page marked.
const savesFirst = (include) => !!page && isMade(page) && isDirty() && exportPages(include).some((p) => p.name === page);
const exportDialog = bindExportDialog({
  result: exportResult,
  names: (folders, include) => siteExportNames(readForExport(), page, folders, include),
  made: () => unpublishedPages(),
  unsaved: (include) => (savesFirst(include) ? pageTitle() : null),
  told: (t) => { note(t); updateUi(); },
  fallback: () => $('pages-toggle'),
  write: {
    site: async (opts, back, start) => {
      const include = opts.include || [];
      readForExport();
      if (!(await exportCheck(exportPages(include).map(({ name }) => name ?? null), back, true, include))) return null;
      let savedFirst = null;
      if (savesFirst(include)) {
        // false: the browser would not keep it (storage full or blocked); null: another tab's save was asked about and not settled.
        const title = pageTitle(), kept = await saveAsked();
        if (kept === false) return { stopped: `Not exported: your changes to ${title} could not be saved in this browser, so nothing was exported or marked Published. To keep them, export a Page file${include.includes(page) ? '; to export the rest, pick Export without them' : ''}.` };
        if (!kept || isDirty()) return { stopped: `Not exported: ${title} was not saved, so nothing was exported or marked Published.` };
        savedFirst = title;
      }
      start();
      const titles = unpublishedPages().filter((p) => include.includes(p.name)).map((p) => p.title);
      const got = await writeSiteZip(readForExport(), page, opts);
      got.savedFirst = savedFirst;
      got.published = titles;
      if (include.length && !publishPages(include)) { got.notKept = true; got.text += '; this browser would not keep them marked Published'; }
      return got;
    },
    onefile: (back, start) => { start(); return writeOneFile(readForExport(), page); },
    html: (back, start) => writePageHtml(back, start),
    md: (back, start) => { start(); return writePageMarkdown(); },
    pagefile: (back, start) => { start(); return { name: pageFile.download() }; },
  },
});
const cancelPagePrint = bindPrintSite({ read: readForExport, current: page, failed: fail, told: (t) => { note(t); updateUi(); } }); // print-site.js
bindExportPreview({ read: () => { if (editing) finishTextEdit(); return model; }, current: page, told: (t) => { note(t); updateUi(); } }); // export-preview.js

// keep: a press on Desktop or Mobile, or Alt+Shift+M: the selected block, or the section in the middle, keeps its place in the
// canvas; a selected block hidden in the other view lets go with a note (view-switch.js; ours).
// auto: the window made the change (view-fit.js), so the view to reopen stays the person's.
function setBp(next, keep = false, auto = false) {
  if (!auto) previewOutputs.close();
  if (!auto && !viewFit.allow(next)) return; // Desktop View in a stage under 768 px draws the phone layout (view-fit.js)
  if (next === bp) return;
  if (keep && sel && !gesture && [sel.bid, ...(sel.more || [])].some((id) => B(sel.sid, id)?.layout?.[next]?.hidden)) { if (editing) finishTextEdit(); note(`Hidden on ${next}`); select(null); }
  // A rule S hold falls as the view changes, before the phone shows (CAP-R2HOLDVIEWUNDO-A/B.json B: held 1/2/7/15, on the phone
  // and back on desktop 1/2/5/15). Not read: a narrowing's hold, which still drops its rows.
  // With the edit open it closes first, so the fall is not undone by the edit putting back its own area (review-746).
  if (unsettled?.lost && unsettled.bp === bp) { if (editing) finishTextEdit(); settleTextRows(); }
  // An undone hold is gone for good once the view changes: redone on the phone, or back on desktop and redone there, it never
  // falls (CAP-R2REDOPHONE-A/B.json P and Q, CAP-R2REDOROUNDTRIP.json R1 and R2: 1/2/7/15 with 12 rows to the end).
  holdUndone = null;
  cornerFour = null;
  if (shapeUi?.kind === 'anchor') closeShapePop();
  if (editing) finishTextEdit();
  if (gesture) cancelGesture();
  removedNote.drop(); // the offer is for a desktop edit
  const place = keep ? readPlace(doc, sel && blockEl(sel.bid)) : null;
  bp = next; if (!auto) keepView(page, bp); // a reload opens this view again (model-key.js)
  setLiveView(bp);
  // A Text in columns draws one column on the phone (text-columns.js columnsCss), so its section draws again too.
  for (const s of model.sections) if (s.blocks.some((b) => b.designMobile || (b.type === 'text' && textCols(b.design)))) renderSectionDom(s.id);
  for (const s of model.sections) markViewHidden(sectionEl(s.id), s, bp); // faded in the view it is hidden in
  previewOutputs.sync();
  stage.classList.toggle('is-mobile', bp === 'mobile');
  phoneWidth.show(bp === 'mobile'); // the width chip (phone-width.js)
  deskWidth.show(bp === 'desktop'); // the Desktop width chip (desk-width.js)
  phonePeek?.draw(); // Desktop only (phone-peek.js)
  // Phones use overlay scrollbars, so the preview must not lose width to one.
  doc.documentElement.style.scrollbarWidth = bp === 'mobile' ? 'none' : '';
  for (const sec of model.sections) { drawLabels(sec.id); drawPhoneNote(sec.id); drawBlank(sec.id); }
  // The panel shows this view's own values (FORMFIELDS.json, phone; CAP-L6GOTO.json).
  if (sel && designOpen === sel.bid) { const top = blockPanel.scrollTop; renderBlockPanel(); blockPanel.scrollTop = top; }
  requestAnimationFrame(() => {
    givePlace(doc, place, { block: blockEl, section: sectionEl });
    grid.redraw(); // Show Grid in this view's rows and columns
    hiddenShow.redraw(); // the blocks hidden in this view
    findBar.refresh(); // the Find bar's rings and edge marks (find-marks.js)
    drawSelection();
    updateUi();
  });
}
// Preview (oracle "Toggle preview mode"): the page without editor chrome; Escape or the
// button again leaves it. Our developer tools sit behind the menu next to it.
// Reload page preview (TOPBAR.json): ours draws the canvas again from the model.
document.getElementById('reload-preview').addEventListener('click', () => { renderAll(); if (document.body.classList.contains('is-preview')) { startPageMotion(doc, rowsOfBlock, { less: lessMotion() }); playSiteAnim(doc, model.siteStyles); } });
// Ctrl+Shift+D shows our developer menu, which stays out of the bar otherwise. With a block selected it is Duplicate beside.
document.addEventListener('keydown', (e) => { if (e.ctrlKey && e.shiftKey && e.code === 'KeyD' && !sel) { e.preventDefault(); document.body.classList.toggle('dev-tools'); } });

const rowsOfBlock = (id) => { for (const sec of model.sections) { const b = sec.blocks.find((x) => x.id === id); if (b) return b.animations && animRowsOf(b); } return null; };
let previewScripts = null;
function setPreview(on) {
  // What was picked comes back on leaving, after the key's other listeners have run (preview-return.js; ours).
  if (on) {
    previewKept = keepPicked({ sel, editing, designOpen, designTab, dlgTab, editSid, sectionTab, layersSid: layersPanel.hidden ? null : layersPanel.dataset.sid });
    // A view switch or a layout move may already have closed the writer. Keep only the picked text's place.
    const left = !editing && sel && !sel.more?.length && selectionLeft.get(sel.bid);
    selectionLeft.clear();
    if (left) selectionLeft.set(sel.bid, left);
    if (editing) finishTextEdit(); // commit the last keystroke and its range before the published scripts run
    for (const o of model.sections.flatMap((x) => x.blocks)) previewed.set(o.id, o.html);
  } else {
    cancelPagePrint();
    const k = previewKept;
    previewKept = null;
    setTimeout(() => { if (!document.body.classList.contains('is-preview')) givePicked(k, previewReturn); });
  }
  const redraw = !on && !!previewScripts?.leave(); // the phone menu closes while Preview still holds it
  if (!on) { stopPageMotion(); if (doc) playSiteAnim(doc, null, false); }
  if (on) removedNote.drop(); // nothing changes the page from Preview
  document.body.classList.toggle('is-preview', on);
  doc?.body.classList.toggle('is-preview', on);
  canvasKeys(doc); // the header's links and the blocks' fields take Tab in Preview only
  for (const s of [...model.sections, ...(model.footer || [])]) markCells(s.id); // Preview carries no grid roles; leaving gives them back (grid-aria.js)
  syncDark(); // Preview takes the dark themes when the system asks for dark (ss-dark-mode.js)
  if (on) previewScripts?.enter(model.siteStyles); else if (redraw) renderAll(); // what those scripts opened or added goes with Preview
  if (!on) previewLinks.close(); // a page's Open or Stay note goes with Preview
  if (!on) { doc?.querySelectorAll('.cdk-image-lightbox, body > .form-lightbox').forEach((x) => x.remove()); doc?.documentElement.feUnlock?.(true); }
  if (!on) doc?.querySelectorAll('.followup-question-container').forEach((x) => { x.hidden = true; if (x.firstElementChild) x.firstElementChild.disabled = true; });
  if (!on) { doc?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); doc?.querySelectorAll('.native-video-player video, .audio-player audio').forEach((v) => v.pause()); } // no controls while editing
  previewOutputs.preview(on);
  previewDevice.preview(on); // Rotate shows in Preview only; leaving draws the phone upright (preview-device.js)
  deskWidth.preview(on); // and a tablet width's Rotate (desk-width.js)
  $('preview').setAttribute('aria-pressed', String(on));
  $('page-state').textContent = on ? 'Previewing' : saveConflict?.note() || pageStatus(page);
  if (on) { closeFloating(); closeSectionPanel(); designOpen = null; animStopPreview(); select(null); syncAnimView(null); startPageMotion(doc, rowsOfBlock, { less: lessMotion() }); playSiteAnim(doc, model.siteStyles); } // Site Styles Animations play here as on the page
  grid.redraw(); // Show Grid is off in Preview and back after it
  hiddenShow.redraw(); // and Show Hidden Blocks
  animMarks.redraw(); // and the Animations marks (anim-badges.js)
}
let previewKept = null;
const previewReturn = { has: (sid, bid) => !!S(sid) && (bid == null || !!B(sid, bid)), select,
  shown: (sid, bid) => !B(sid, bid)?.layout?.[bp]?.hidden, hidden: () => { note(`Hidden on ${bp}`); renderPanel(); }, // nothing may be selected after, so draw the note now
  write: (sid, bid) => {
    const b = B(sid, bid), left = selectionLeft.get(bid);
    if (editing || !sectionEditable(model, sid) || b.type !== 'text' || !left || b.html !== left.html) return false;
    if (!textRange(blockEl(bid)?.querySelector('.sqs-html-content'), left)) return false;
    frame.focus({ preventScroll: true });
    startTextEdit(sid, bid);
    return true;
  },
  openEdit: (bid, p) => { const b = B(sel.sid, bid); dblPanel = null; kidSizeOpen = null; designOpen = bid; if (dialogOf(b)) dlgTab = p.dlgTab; else designTab = p.tab; updateUi(); },
  openSection: (sid, tab) => { openEditSection(sid, { restore: true }); sectionTab = tab; renderSectionPanel(); placeChrome(); },
  openLayers: (sid) => { layersPanel.dataset.sid = sid; layersPanel.dataset.openerSid = sid; renderLayersPanel(); layersPanel.hidden = false; markChromeOpen(); } };
// A reload reopens the place the tab was left at: the canvas's scroll and what was picked, as Preview gives it back (reload-place.js; ours).
bindReloadPlace({ name: () => page, doc: () => doc, sectionEl, give: (k) => givePicked(k, previewReturn),
  picked: () => (document.body.classList.contains('is-preview') ? previewKept : keepPicked({ sel, designOpen, designTab, dlgTab, editSid, sectionTab, layersSid: layersPanel.hidden ? null : layersPanel.dataset.sid })) });
// Preview plays each row's With less motion (anim-reduced.js) when the browser asks for less motion, or Shift is held on the button.
let previewLess = false;
const lessMotion = () => previewLess || !!doc?.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
$('preview').addEventListener('click', (e) => { previewLess = e.shiftKey; setPreview(!document.body.classList.contains('is-preview')); });
// An Escape a popup on the page took (an image or form lightbox: preventDefault) closes only that popup, so a form's typing
// is kept for its next opening and Preview stays (ours, not read on the oracle).
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented && document.body.classList.contains('is-preview')) setPreview(false); });
$('bp-desktop').addEventListener('click', () => setBp('desktop', true));
$('bp-mobile').addEventListener('click', () => { if (bp === 'mobile' && viewFit.auto) keepView(page, 'mobile'); viewFit.chose('mobile'); setBp('mobile', true); });
choiceArrows($('top-bar')); // Device: one Tab stop, moved by the arrows (stroke-keys.js)
// A picked phone width redraws the canvas; its body's ResizeObserver moves the chrome, this catches the rest (phone-width.js).
const phoneWidth = bindPhoneWidth({ stage, redraw: () => { previewDevice.draw(); requestAnimationFrame(() => { placeChrome(); placePhoneLines(); drawSelection(); placeToolbar(); placeBlockPanel(); }); } });
// A picked desktop width draws the frame narrower, centred on grey; the chrome follows as for a phone width (desk-width.js).
const deskWidth = bindDeskWidth({ stage, redraw: () => requestAnimationFrame(() => { placeChrome(); grid.redraw(); drawSelection(); placeToolbar(); placeBlockPanel(); }) });
deskWidth.show(bp === 'desktop');
// A stage under 768 px shows Mobile View, with a note, until it is wide enough for Desktop View again (view-fit.js).
const viewFit = bindViewFit({ stage, button: $('bp-desktop'), view: () => bp, show: (next) => setBp(next, true, true), changed: () => { for (const s of model.sections) drawPhoneNote(s.id); } });
stage.querySelector('.phone-width .pw-chip').after(phoneNums.button); // the Phone order switch beside the chip (phone-numbers.js)
// Preview's Rotate beside the chip turns the phone sideways (preview-device.js); the chrome follows as for a picked width.
const previewDevice = bindPreviewDevice({ stage, phoneWidth, redraw: () => requestAnimationFrame(() => { placeChrome(); placePhoneLines(); drawSelection(); placeToolbar(); placeBlockPanel(); }) });
phoneNums.button.after(previewDevice.button);
// A press on a block in the peek opens the Mobile view with that block selected and in view; elsewhere, at its section.
phonePeek = bindPhonePeek({ stage, toggle: $('phone-peek-toggle'), model: () => model, sid: () => sel?.sid || editSid || hoverSid, bid: () => sel?.bid, view: () => bp,
  canvas: () => frame.contentDocument,
  open: (sid, bid) => {
    setBp('mobile');
    const pick = !!bid && !!S(sid) && !!B(sid, bid);
    if (pick) select({ sid, bid });
    requestAnimationFrame(() => requestAnimationFrame(() => { (pick ? blockEl(bid) : sectionEl(sid))?.scrollIntoView({ block: pick ? 'center' : 'start' }); placeChrome(); if (pick) drawSelection(); }));
  } });
document.addEventListener('keydown', onKey);
// F6 and Shift+F6: the top bar, the canvas, the open panel and the block toolbar, round (region-keys.js). Before onKey, so a Text
// being written keeps its edit open.
const regionPanels = [[blockPanel, 'Edit panel'], [sectionPanel, 'Edit Section'], [siteStyles, 'Site Styles'], [layersPanel, 'Layers'], [addMenu, 'Add Block']];
const enterCanvas = () => {
  if (!$('preview-output').hidden) { $('preview-output').focus({ preventScroll: true }); return; }
  frame.focus({ preventScroll: true });
  if (editing?.ce?.isConnected) { editing.ce.focus({ preventScroll: true }); return; }
  const b = sel && blockEl(sel.bid);
  if (b) { if (!b.hasAttribute('tabindex')) b.tabIndex = -1; b.focus({ preventScroll: true }); return; }
  const s = !document.body.classList.contains('is-preview') && model.sections.find((x) => sectionEl(x.id) && sectionEditable(model, x.id));
  if (s) chromeKeys.open(s.id, true);
};
const regionKeysOf = regionKeys({ doc: document,
  leave: (name) => { if (name === 'canvas' && chromeKeys.sid()) { chromeKeys.forget(); placeChrome(); } },
  regions: () => {
    const [p, label] = regionPanels.find(([el]) => !el.hidden && el.getClientRects().length) || [];
    const text = editing && !editing.soft && toolbar.hidden && !textBar.hidden;
    return [
      { name: 'top', label: 'Top bar', el: document.querySelector('header.bar'), shown: true },
      { name: 'canvas', label: 'Canvas', el: frame, owns: (a) => chrome.contains(a) || $('preview-output').contains(a), shown: true, enter: enterCanvas },
      { name: 'panel', label, el: p, shown: !!p },
      text ? { name: 'toolbar', label: 'Text toolbar', el: textBar, shown: true, enter: () => textKeys.open() }
        : { name: 'toolbar', label: 'Block toolbar', el: toolbar, shown: !!sel && !toolbar.hidden, enter: () => barKeys.open() },
    ];
  } });
const regionKey = (e) => { regionKeysOf.key(e); };
document.addEventListener('keydown', regionKey, true);

// ---------- boot ----------
// An empty Text shows its hint in the editor: added, left, selected, in an edit, on the phone, and it goes on
// the first letter (CAP-TEXTEMPTY.json). The hint sits on the first line, and only while it is a paragraph. With more
// empty lines, only while the caret is or last was on that first one (CAP-T3EMPTY.json, CAP-T3EMPTY2.json).
// A mark on the content box, outside the block's HTML, so the model stays clean.
const caretOnFirstLine = new Set();
function markEmptyText(doc) {
  const at = doc.getSelection()?.anchorNode;
  for (const ce of doc.querySelectorAll('.sqs-block-html .sqs-html-content')) {
    const first = ce.firstElementChild, id = ce.closest('.fe-block')?.dataset.blockId;
    if (at && ce.contains(at)) { if (first?.contains(at)) caretOnFirstLine.add(id); else caretOnFirstLine.delete(id); }
    const empty = first?.tagName === 'P' && !ce.textContent && first.querySelectorAll('br').length < 2;
    ce.classList.toggle('is-text-empty', !!empty && (ce.children.length === 1 || caretOnFirstLine.has(id)));
  }
  tintEmptyText(doc);
}
// The hint's colour (text-hint-color.js, WCAG 1.4.3 where the oracle has a fixed grey): from the Text's own colour and the
// colour under it, as --fe-text-hint on the content box (editor-frame.css). It follows a theme, a palette, a block's
// Background or Dark preview: a style, theme or head change paints it again.
function colourUnder(el) {
  const W = el.ownerDocument.defaultView, layers = [];
  const add = (e) => { const c = e && parseColor(W.getComputedStyle(e).backgroundColor); if (c && c[3] > 0) layers.push(c); return (c?.[3] ?? 0) >= 1; };
  for (let e = el; e; e = e.parentElement) {
    if (e.classList.contains('page-section') && add(e.querySelector(':scope > .section-background'))) break;
    if (add(e)) break;
  }
  return layers.reduceRight((under, c) => colourOver(c, under), [255, 255, 255]);
}
function tintEmptyText(doc) {
  const W = doc.defaultView;
  for (const ce of doc.querySelectorAll('.sqs-html-content[style*="--fe-text-hint"]:not(.is-text-empty)')) { ce.style.removeProperty('--fe-text-hint'); if (!ce.getAttribute('style')) ce.removeAttribute('style'); }
  for (const ce of doc.querySelectorAll('.sqs-html-content.is-text-empty')) {
    const first = ce.firstElementChild; if (!first) continue;
    const c = hintColor(W.getComputedStyle(first).color, colourUnder(ce));
    if (ce.style.getPropertyValue('--fe-text-hint') !== c) ce.style.setProperty('--fe-text-hint', c);
  }
}
function watchEmptyText() {
  const doc = frame.contentDocument;
  markEmptyText(doc);
  new MutationObserver(() => markEmptyText(doc)).observe(doc.body, { childList: true, characterData: true, subtree: true });
  doc.addEventListener('selectionchange', () => markEmptyText(doc));
  const W = doc.defaultView;
  let tint = 0;
  const retint = () => { if (!tint) tint = W.requestAnimationFrame(() => { tint = 0; tintEmptyText(doc); }); };
  new MutationObserver(retint).observe(doc.body, { attributes: true, attributeFilter: ['data-section-theme', 'class', 'style'], subtree: true });
  new MutationObserver(retint).observe(doc.head, { childList: true, characterData: true, subtree: true });
}

// A link a page file set opens in a new tab only on a safe scheme and away from the editor's own origin: page.html there
// would run the page's scripts with the editor's origin.
function opensOut(href) {
  if (!linkSafe(href)) return false;
  try { return new URL(href, location.href).origin !== location.origin; } catch { return false; }
}
function boot() {
  watchEmptyText();
  frame.contentDocument.addEventListener('keyup', (e) => { if (!editing?.caretGone) return; win.getSelection().removeAllRanges(); if (!e.metaKey && !e.ctrlKey) editing.caretGone = false; });
  frame.contentWindow.addEventListener('scroll', () => { phonePeek?.follow(); letGoOutOfView(); placeToolbar(); placeChrome(); placeLayouts(); placeBlockPanel(); placePhoneLines(); placeThemeChips(); placeBarPopovers(); findBar.refresh(); pageMap?.draw(); followTextBar(); }, { passive: true });
  // The canvas changes width when the layout switches; place the overlays again once it has.
  // Watch the canvas page itself: it reflows after the canvas element changes width. Not View Layouts: a pick reflows the
  // page too, and pickMovesLayouts has placed the panel for it already; the window's resize below places it.
  new frame.contentWindow.ResizeObserver(() => { placeToolbar(); placeChrome(); placeBlockPanel(); placePhoneLines(); placeThemeChips(); findBar.refresh(); pageMap?.draw(); followTextBar(); }).observe(frame.contentDocument.body);
  window.addEventListener('resize', () => { placeToolbar(); placeChrome(); placeLayouts(); placeBlockPanel(); placeBarPopovers(); findBar.refresh(); followTextBar(); if (!dialogEl.hidden && sel) placeDialog(B(sel.sid, sel.bid)); });
  frame.contentDocument.addEventListener('pointermove', onHover);
  frame.contentDocument.addEventListener('pointerover', onHoverSection);
  frame.contentDocument.documentElement.addEventListener('pointerleave', () => setHover(null));
  // A block reached by Tab shows the hover ring and pill, and its section the hover outline (J12, focus-hover.js).
  // A Tab onto the block the pointer is already on draws it again, so its pill shows the keys.
  focusHover = bindFocusHover(frame.contentDocument, { setHover: (bid) => { if (bid && bid === hoverBid) drawHover(); else setHover(bid); }, hoverOf: () => hoverBid, preview: () => document.body.classList.contains('is-preview'),
    section: (sid) => { if (sid !== hoverSid && S(sid) && sectionEditable(model, sid)) { hoverSid = sid; placeChrome(); } } });
  bindMeasureGaps(frame.contentDocument, { sel: () => sel, busy: () => !!gesture || !!editing || document.body.classList.contains('is-preview'), area: (sid, id) => { const b = S(sid) && B(sid, id); return b && lay(b)?.area; }, fe: (sid) => S(sid) && sectionEl(sid) && feEl(sid), also: window }); // Alt shows the gaps to the block pointed at (measure-gaps.js)
  frame.contentDocument.addEventListener('pointerdown', () => { closeFloating(); closeSectionPanel(); }, true);
  frame.contentDocument.addEventListener('contextmenu', onContextMenu);
  menuKeys.watch(frame.contentDocument);
  bindRowCount([document, frame.contentDocument], { menu: contextMenu, open: () => !contextMenu.hidden && !!contextMenu.dataset.sid }); // a number typed before Insert Row Here (row-insert.js)
  chromeKeys.watch(frame.contentDocument);
  // Add Block and Layers give the focus back to the section button that opened them, as Edit Section does.
  const panelBack = () => { const p = !addMenu.hidden ? addMenu : !layersPanel.hidden ? layersPanel : null; return p && p.dataset.sid === chromeSid() ? (p === addMenu ? 'add-block' : 'layers') : null; };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const back = takeSectionEscape(), was = editSid, opener = panelBack(); closeFloating(); closeSectionPanel(); if (was && !editSid) back?.(chrome)?.focus({ preventScroll: true }); if (opener) chrome.querySelector(`[data-sc="${opener}"]`)?.focus({ preventScroll: true }); if (designOpen) { designOpen = null; updateUi(); } } });
  frame.contentDocument.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !vAlignOpen && pinPop.hidden) { closeFloating(); closeSectionPanel(); } }); // An open toolbar menu is onKey's, and the block stays selected
  doc = frame.contentDocument;
  failNote.watch(doc); // a press or key in the canvas is the author's next action too (fail-line.js)
  watchRaw(doc); // author HTML written into the canvas by any other path is put in place cleaned too (raw-held.js)
  doc.head.insertAdjacentHTML('beforeend', `<style data-fe-list-markers>${listMarkerCss()}</style>`); // a marker picked while writing shows at once
  win = frame.contentWindow; grid.watch(win);
  win.addEventListener('resize', () => { fitScaledText(doc); fitSummaryWalls(doc); }); // a resize or a view switch refits Scaled Text
  doc.addEventListener('pointerdown', dialogPress, true);
  win.addEventListener('keydown', holdDialogEscape, true);
  win.addEventListener('keydown', removedNote.key, true); // Escape on the canvas hides the Removed note
  doc.addEventListener('pointerdown', closeLinkOutside, true);
  doc.addEventListener('pointerdown', pressGridNumber, true);
  // Show Grid's gutters (gap-drag.js): a drag sets the section's Column gap or Row gap as Edit Section's Custom rows do, one undo step.
  bindGapDrag({ ready: () => gridShown() && !gesture && !editing && !document.body.classList.contains('is-preview'), measure: (sid) => (S(sid) && sectionEl(sid) ? measure(feEl(sid)) : null),
    section: (t) => { const el = t.closest?.('section[data-section-id]'), sid = el?.dataset.sectionId; return sid && S(sid) && !S(sid).locked && el.querySelector('.fluid-engine')?.contains(t) && !t.closest('.fe-block') ? sid : null; },
    begin: (sid) => { const s = S(sid), before = JSON.stringify(model), was = [s.gap, s.rowGap]; let act = 'gap', v = s.gap;
      return { set: (axis, n) => { act = axis === 'col' ? 'gap' : 'rowGap'; v = n; if (axis === 'col') { s.rowGap = s.rowGap ?? s.gap; s.gap = n; } else s.rowGap = n; renderSectionDom(sid); },
        end: (keep) => { if (keep) { commit(before, `Section ${sid} ${act} set to ${v}`); return; } [s.gap, s.rowGap] = was; if (was[1] === undefined) delete s.rowGap; renderSectionDom(sid); updateUi(); } }; } }).watch(doc);
  bindLightbox(doc, () => doc.body.classList.contains('is-preview'));
  bindLightboxZoom(doc, () => doc.body.classList.contains('is-preview'));
  bindImageMagnify(doc, () => doc.body.classList.contains('is-preview')); // the canvas shows no lens
  bindImageHotspots(doc, () => doc.body.classList.contains('is-preview')); // the canvas draws the points, Preview opens them
  bindImageCompare(doc, () => doc.body.classList.contains('is-preview')); // the canvas holds the handle at the middle
  bindCompareHint(doc, () => doc.body.classList.contains('is-preview'), swingAt, SWING_MS); // Preview swings it once in view
  bindLightboxMorph(doc, () => doc.body.classList.contains('is-preview'));
  bindLightboxGallery(doc);
  bindLightboxGrid(doc, gridCols, gridMove); // All pictures, the open lightbox as a grid
  bindLightboxCaption(doc);
  bindPhonePrefix(doc);
  // Edit Footer and Done Editing Footer: the selection and the hovered section let go, the canvas drawn again (footer-edit.js).
  bindFooterEdit(doc, () => { if (editing) finishTextEdit(); removedNote.drop(); hoverSid = null; select(null); renderAll(); placeChrome(); });
  // The rule's Add Section, Add from List, Duplicate, Move Up, Move Down and Remove for the footer's sections, one undo step each (footer-sections.js).
  bindFooterSections(doc, { on: footerEditing, model: () => model, act: (act, sid, btn) => {
    if (editing) finishTextEdit();
    if (act === 'add-list') { openAddSection(model.footer.at(-1)?.id ?? null, true, btn, false, true); return; }
    const before = JSON.stringify(model);
    const label = footerSectionAct(model, act, { newId, blank: blankSection, copy: copySectionIds, ask: (q) => window.confirm(q) });
    if (!label) return;
    if (act === 'remove') { if (sel?.sid === sid) sel = null; if (editSid === sid) closeSectionPanel(); hoverSid = null; }
    renderAll(); placeChrome();
    commit(before, label);
  } });
  const pictureEd = { off: () => document.body.classList.contains('is-preview'), sectionOf: (sid) => (S(sid) && sectionEl(sid) ? measure(feEl(sid)) : null), hover: (sid, bid = null) => { const to = bid ? null : sid; if (to !== hoverSid) { hoverSid = to; placeChrome(); } setHover(bid); }, isImage: (sid, bid) => B(sid, bid)?.type === 'image', read: (f) => readPicture(f).catch(() => null), refuse: (t) => { fail(t); updateUi(); }, add: (sid, fill) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); if (!addBlock(sid, 'Image')) return; landedPast = false; fill(B(sid, sel.bid), S(sid), bp); renderSectionDom(sid); commit(before, 'Added an image'); },
    // A drop of several pictures: each its own Image, the ids kept apart (they share a millisecond), selected as a group.
    addMany: (sid, fills) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); const ids = addInDropOrder(sid, fills.map(() => 'Image'), fills); if (!ids) return; landedPast = false; sel = { sid, bid: ids[0], ...(ids.length > 1 ? { more: ids.slice(1) } : {}) }; renderSectionDom(sid); commit(before, `Added ${ids.length} images`); },
    // A picture dropped on an Image block: Replace's change, the block selected (picture-drop.js).
    replace: (sid, bid, fill) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); fill(B(sid, bid)); setHover(null); select({ sid, bid }); renderSectionDom(sid); commit(before, 'Image replaced'); renderBlockPanel(); } };
  bindPictureDrop(doc, pictureEd);
  bindEmptyImageAdd(doc, pictureEd); // the + on a new Image opens Add an Image's file picker (image-empty-add.js)
  bindTextDrop(doc, { ...pictureEd, addTexts: (sid, fills) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); const kinds = fills.map((f) => f.kind || 'Text'); const ids = addInDropOrder(sid, kinds, fills); if (!ids) return; landedPast = false; sel = { sid, bid: ids[0], ...(ids.length > 1 ? { more: ids.slice(1) } : {}) }; renderSectionDom(sid); if (bp === 'desktop') { const m = measure(feEl(sid)); for (const id of ids) { const a = B(sid, id).layout.desktop.area; a[2] = Math.max(a[2], a[0] + contentRows(B(sid, id), m)); } growRows(S(sid)); renderSectionDom(sid); } const word = kinds.every((k) => k === kinds[0]) ? kinds[0].toLowerCase() : 'block'; commit(before, ids.length > 1 ? `Added ${ids.length} ${word}s` : `Added a ${word}`); if (ids.length === 1 && kinds[0] === 'Chart') openEdit(B(sid, ids[0])); } }); // a .txt, .md, .csv or .tsv file dropped from the computer (text-drop.js, csv-drop.js)
  bindLinkDrop(doc, { off: pictureEd.off, sectionOf: pictureEd.sectionOf, hover: (sid) => pictureEd.hover(sid), add: (sid, fill, name) => { if (editing) finishTextEdit(); const before = JSON.stringify(model); if (!addBlock(sid, name)) return; landedPast = false; fill(B(sid, sel.bid), S(sid), bp); renderSectionDom(sid); commit(before, `Dropped a link as ${name === 'Image' ? 'an Image' : `a ${name}`}`); } }); // a link or picture from another tab (link-drop.js)
  pageFile.watch(doc); // a page file dropped on the canvas opens it (page-file.js)
  bindVideoPlayer(doc, () => doc.body.classList.contains('is-preview'));
  startRates(doc, startRate, false); // a Video block plays at its Starting speed (video-start-speed.js)
  bindAudioPlayers(doc, () => !doc.body.classList.contains('is-preview')); // an Audio block plays in Preview only (audio-block.js)
  bindTranscripts(doc, () => !doc.body.classList.contains('is-preview')); // its transcript opens and seeks in Preview only (audio-transcript.js)
  soloVideos(doc, () => doc.body.classList.contains('is-preview')); // one video with sound at a time, in Preview only
  bindTextPaste(doc, { off: () => !!editing || !!gesture || document.body.classList.contains('is-preview'), to: () => sel?.sid || hoverSid, section: S, came: () => { placeNext = !!pasteWait?.place; pasteWait = null; }, clip: (sid) => { const p = placeNext; placeNext = false; if (performance.now() - pasteFell < 500) { pasteFell = -Infinity; return; } pasteClipTo(sid, p); }, picture: pictureEd, add: (sid, fill, name = 'Text') => { const before = JSON.stringify(model); if (!addBlock(sid, name)) return; landedPast = false; fill(B(sid, sel.bid)); renderSectionDom(sid); commit(before, name === 'Text' ? 'Pasted text' : `Pasted a link as ${name === 'Image' ? 'an Image' : 'a Video'}`); } }); // text from another app (text-paste.js)
  new win.Function(IMAGE_EFFECT_SCRIPT)();
  new win.Function(MARQUEE_SCRIPT + ACCORDION_SCRIPT + MAP_SCRIPT)(); // the Scrolling block's moving text (marquee.js), Preview's accordion titles and map zoom
  previewScripts = bindPreviewScripts(win, () => document.body.classList.contains('is-preview'), new URL(publishedHref, location.href).href); // the published page's other scripts, live in Preview only (preview-scripts.js)
  watchShapeRects(doc, rectPath);
  bindTriggers(doc, rowsOfBlock, undefined, { get matches() { return lessMotion(); } });
  doc.addEventListener('pointerdown', onDown);
  doc.addEventListener('pointermove', onMove);
  // Shift pressed or let go with the pointer still takes or frees the axis at once (drag-axis.js).
  const shiftLock = (e) => { if (e.key === 'Shift' && gesture?.type === 'move' && gesture.lastEvent) { if (e.type === 'keyup') gesture.shiftFree = true; updateMove({ ...gesture.lastEvent, shiftKey: e.type === 'keydown' }); } };
  doc.addEventListener('keydown', shiftLock);
  doc.addEventListener('keyup', shiftLock);
  // Cmd or Ctrl pressed or let go with the pointer still takes or frees the center snap at once (drag-free.js).
  const freeLock = (e) => { if (gesture?.type === 'move' && gesture.lastEvent && holdFree(e)) updateMove(gesture.lastEvent); };
  doc.addEventListener('keydown', freeLock);
  doc.addEventListener('keyup', freeLock);
  doc.addEventListener('pointerup', onUp);
  doc.addEventListener('pointercancel', onCancel);
  doc.addEventListener('touchmove', onTouchMove, { passive: false });
  // A touch holds its pointer on the block it landed on, and taking that over fires this event on
  // the block too. Only losing our own capture on the root ends a gesture (X11).
  doc.addEventListener('lostpointercapture', (e) => {
    if (e.target === doc.documentElement && gesture && gesture.type !== 'pending' && e.pointerId === gesture.pointerId) onUp(e);
  });
  bindHandleFit(doc, { lone: () => (sel && !sel.more?.length && !parentStack(sel.sid, sel.bid) && !document.body.classList.contains('is-preview') ? { sid: sel.sid, bid: sel.bid } : null), fit: fitByHandle }); // before onDblClick: a handle's double-click fits (handle-fit.js)
  doc.addEventListener('dblclick', onDblClick);
  bindPhoneEmpty(doc, phoneEmptyAct); // the Mobile view's notes in a section with nothing to show (phone-empty.js)
  // A blank section's panel (blank-hint.js): Add Block as the chrome's, a picture as a dropped one, a layout in its place.
  bindBlankHint(doc, (sid, act, btn) => {
    if (!S(sid) || document.body.classList.contains('is-preview')) return;
    if (editing) finishTextEdit();
    if (act === 'layout') { openAddSection(sid, false, btn, true); return; }
    if (act === 'add-image') { pickPicture(doc, pictureEd, sid); return; }
    select(null); chromeKeys.forget(); hoverSid = sid; placeChrome();
    chrome.querySelector('button[data-sc="add-block"]')?.click();
  });
  doc.addEventListener('keydown', regionKey, true); // F6 from the canvas (region-keys.js)
  // Home and End: the section's first and last block; PageUp and PageDown: the first block of the section above or below (block-nav.js).
  bindBlockNav(doc, { sel: () => sel, busy: () => !!gesture || !!editing || document.body.classList.contains('is-preview'), view: () => bp,
    sections: () => [...model.sections, ...(model.footer || [])].filter((s) => sectionEditable(model, s.id)),
    select: (sid, bid) => select({ sid, bid }), blockEl, sectionEl });
  // A lift takes its before from the normalized rows, as a drag's start does (prepare): one Cmd+Z after a phone resize by keys
  // gives the oracle's undo, its stretched rows already remapped (T0017, j14-trace-resizes.mjs).
  keyLift = bindKeyLift(doc, { sel: () => sel, busy: () => !!gesture || !!editing || document.body.classList.contains('is-preview'), locked: () => anyLocked(selBlocks()), heldLock: () => note(sayLocked()), parentStack, model: () => { normalize(sel.sid); return JSON.stringify(model); }, commit, say: (t) => { keySay.textContent = t; },
    restore: (sid, before) => { const i = model.sections.findIndex((s) => s.id === sid), was = JSON.parse(before).sections.find((s) => s.id === sid); if (i < 0 || !was) return; model.sections[i] = was; renderSectionDom(sid); updateUi(); } }, [document]); // before onKey (key-lift.js)
  doc.addEventListener('keydown', onKey); doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented && document.body.classList.contains('is-preview')) setPreview(false); }); // a press on the previewed page moves keys here
  // A link, an image map's area or a form on the canvas never navigates: not with a middle press, not to a new top window
  // (a page.html opened from there would run the page's scripts with the editor's origin). The editor's own forms
  // cancel their send themselves (form-fields.js formSubmitJs). While editing, a canvas form is never sent at all: its
  // submit stops here, before the form's own onsubmit, so Enter in a field (noValidate, canvasKeys) shows no Thank you!
  // and changes nothing. Preview sends it as the published page does, the browser's own checks first.
  doc.addEventListener('auxclick', (e) => { if (e.target.closest('a, area')) e.preventDefault(); });
  doc.addEventListener('submit', (e) => { e.preventDefault(); if (!document.body.classList.contains('is-preview')) e.stopImmediatePropagation(); }, true);
  doc.addEventListener('click', (e) => {
    if (e.target.closest('a, area')) { e.preventDefault(); if (document.body.classList.contains('is-preview')) previewLinks.press(e.target.closest('a, area')); } else if (e.target.closest('[data-empty-add]')) openAddSection(null, true, e.target.closest('[data-empty-add]')); // appended: no section to place it by
  });
  renderAll(); setBp(viewToReopen(page)); viewFit.sync(); // a reload reopens the view the page was left in, as a press on it (model-key.js), or Mobile View in a narrow window (view-fit.js)
  reopenPlace(); // and the canvas's place, the picked block and its panel (reload-place.js)
  if (takeMadeFocus(page)) $('pages-toggle').focus({ preventScroll: true }); // a page just made opens on its name (page-list.js), not on <body>
  // A reload that opens the page as the model its kept steps lead to gives them back, Undo's and Redo's, names and all (undo-keep.js).
  const keptSteps = keptUndo(keyFor(page), JSON.stringify(model));
  for (const [entry, name, mark] of keptSteps.undo) { pushStep(undoStack, entry, name); setMark(entry, mark); }
  for (const [entry, name, mark] of keptSteps.redo) { redoStack.push(entry); keepLabel('redo', redoStack, name); setMark(entry, mark); }
  setMark(JSON.stringify(model), keptSteps.here); // marks come back with their steps (history-marks.js)
  if (keptSteps.undo.length || keptSteps.redo.length) updateUi();
  // Changes a closed tab left unsaved come back with Restore as one undo step: Cmd+Z goes back to the saved page (draft-keep.js).
  { const q = takeFind(page); if (q) requestAnimationFrame(() => requestAnimationFrame(() => findBar.open(q))); } // opened from Find's All pages (find-pages.js)
  { const at = new URLSearchParams(location.search).get('section'); if (at && S(at)) requestAnimationFrame(() => requestAnimationFrame(() => sectionEl(at)?.scrollIntoView({ block: 'start', behavior: 'instant' }))); } // ?section=id, from a published page's Edit button (page-edit-link.js)
  { const r = takeShow(page); if (r) requestAnimationFrame(() => requestAnimationFrame(() => showProblem(r))); } // Show from Export's check on another page (export-check.js)
  offerDraft(keyFor(page), savedJson, (draft) => {
    if (editing) finishTextEdit();
    const previous = model, before = JSON.stringify(model), previousSelection = sel;
    select(null);
    try {
      model = draft;
      ruleForget();
      renderAll();
    } catch (error) {
      model = previous;
      ruleForget();
      renderAll();
      select(previousSelection);
      throw error;
    }
    pushStep(undoStack, before, 'Restored unsaved changes');
    redoStack.length = 0;
    keepSteps();
    note('Restored unsaved changes');
    updateUi();
  }, window, savedBaseline, () => { placeToolbar(); placeChrome(); followTextBar(); });
  // Expose state for automated checks (cmux / Playwright).
  // Replay mode (?replay) always hides the inspector so the canvas width matches the oracle frame.
  if (new URLSearchParams(location.search).has('replay')) document.body.classList.add('is-replay');
  // The inspector side panel: off by default, remembered per browser (developer menu).
  const insp = $('inspector-toggle');
  const setInspector = (on) => { document.body.classList.toggle('show-inspector', on); insp.setAttribute('aria-pressed', String(on)); insp.textContent = on ? 'Hide inspector' : 'Show inspector'; try { localStorage.setItem('fe-inspector', on ? '1' : ''); } catch {} placeChrome?.(); };
  let inspOn = false; try { inspOn = localStorage.getItem('fe-inspector') === '1'; } catch {}
  setInspector(inspOn);
  insp.addEventListener('click', () => setInspector(!document.body.classList.contains('show-inspector')));
  // Smart punctuation while writing: on by default, remembered per browser (developer menu; text-smartpunct.js).
  const smartBtn = $('smart-punct-toggle');
  const showSmart = () => smartBtn.setAttribute('aria-pressed', String(smartPunctOn()));
  showSmart();
  smartBtn.addEventListener('click', () => { setSmartPunct(!smartPunctOn()); showSmart(); });
  window.fe = {
    get model() { return model; },
    get bp() { return bp; },
    get sel() { return sel ? { sid: sel.sid, bid: sel.bid } : null; }, // the selected block, for the checks
    get selIds() { return sel ? [sel.bid, ...(sel.more || [])] : []; }, // every selected block, a group too
    get gesture() { return gesture; },
    get canUndo() { return undoStack.length > 0; },
    get undoDepth() { return undoStack.length; },
    load(next) {
      model = JSON.parse(JSON.stringify(next));
      ruleForget(); // a loaded page's rules hold its values (render.js ruleValues)
      editSectionOpened.clear(); askedAbout.clear();
      tabOfType.clear(); // as a fresh browser: no tab remembered
      trash.clear(); sectionsRemoved.clear(); // a loaded page has no Removed list
      undoStack.length = 0;
      redoStack.length = 0;
      keepSteps(); // an empty history keeps nothing (undo-keep.js)
      sel = null;
      stored = null;
      scrolledMove = null;
      leftRings = null;
      renderAll();
      return true;
    },
    setBp, isDirty,
    undo,
    normalize,
    measure: (sid) => measure(feEl(sid)),
    contentRows: (sid, bid) => contentRows(B(sid, bid), measure(feEl(sid))), // the rows a block's content needs, for the checks
    select: (sid, bid) => { select(sid ? { sid, bid } : null); return true; },
    edit: (sid, bid) => { startTextEdit(sid, bid); return !!editing; },
    finishEdit: () => { finishTextEdit(); return true; },
    // A blank section added at the page's end, one undo step, as the oracle's Add Section, Add Blank (the replay's blank step).
    addSection: () => { const before = JSON.stringify(model), s = blankSection(newId()); model.sections.push(s); commit(before, 'Added a blank section'); renderAll(); return s.id; },
    addBlock: (sid, name, onList) => { const before = JSON.stringify(model); if (!addBlock(sid, name)) return false; renderSectionDom(sid); frameToLanded(sel.bid); if (onList) commit(before, `Added ${name} to ${sid}`); return true; },
  };
}

if (frame.contentDocument?.readyState === 'complete' && frame.contentDocument.getElementById('page')) boot();
else frame.addEventListener('load', boot, { once: true });
