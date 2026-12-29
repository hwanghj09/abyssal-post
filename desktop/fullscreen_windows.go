package main

import (
	"unsafe"

	webview "github.com/jchv/go-webview2"
	"golang.org/x/sys/windows"
)

var user32 = windows.NewLazySystemDLL("user32.dll")

type rect struct{ left, top, right, bottom int32 }

type monitorInfo struct {
	size         uint32
	bounds, work rect
	flags        uint32
}

// WebView2's Fullscreen API owns only the page. The host must separately
// remove its Win32 frame, using the monitor that actually contains the game.
func bindFullscreen(w webview.WebView) error {
	const (
		styleIndex   = ^uintptr(15) // GWL_STYLE (-16)
		windowFrame  = 0x00cf0000   // WS_OVERLAPPEDWINDOW
		frameChanged = 0x0024       // SWP_FRAMECHANGED | SWP_NOZORDER
	)
	hwnd := uintptr(w.Window())
	var windowed rect
	var oldStyle, zoomed uintptr
	full := false
	show := user32.NewProc("ShowWindow")
	style := user32.NewProc("SetWindowLongW")
	position := user32.NewProc("SetWindowPos")
	if err := w.Bind("abyssalWindowMode", func(enable bool) {
		w.Dispatch(func() {
			if enable == full {
				return
			}
			var target rect
			if enable {
				monitor, _, _ := user32.NewProc("MonitorFromWindow").Call(hwnd, 2)
				var info monitorInfo
				info.size = uint32(unsafe.Sizeof(info))
				if ok, _, _ := user32.NewProc("GetMonitorInfoW").Call(monitor, uintptr(unsafe.Pointer(&info))); ok == 0 {
					return
				}
				zoomed, _, _ = user32.NewProc("IsZoomed").Call(hwnd)
				if zoomed != 0 {
					show.Call(hwnd, 9) // SW_RESTORE
				}
				if ok, _, _ := user32.NewProc("GetWindowRect").Call(hwnd, uintptr(unsafe.Pointer(&windowed))); ok == 0 {
					return
				}
				oldStyle, _, _ = user32.NewProc("GetWindowLongW").Call(hwnd, styleIndex)
				style.Call(hwnd, styleIndex, oldStyle&^windowFrame)
				target = info.bounds
			} else {
				style.Call(hwnd, styleIndex, oldStyle)
				target = windowed
			}
			position.Call(hwnd, 0, uintptr(target.left), uintptr(target.top),
				uintptr(target.right-target.left), uintptr(target.bottom-target.top), frameChanged)
			if !enable && zoomed != 0 {
				show.Call(hwnd, 3) // SW_MAXIMIZE
			}
			full = enable
		})
	}); err != nil {
		return err
	}
	w.Init(`
		document.addEventListener("fullscreenchange", () => abyssalWindowMode(!!document.fullscreenElement));
		window.addEventListener("keydown", e => {
			if (e.code !== "F11" && !(e.altKey && e.code === "Enter")) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			if (e.repeat) return;
			if (document.fullscreenElement) document.exitFullscreen();
			else document.documentElement.requestFullscreen();
		}, true);
	`)
	return nil
}
