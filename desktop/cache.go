package main

import (
	"bytes"
	"net/url"
	"os"
	"path/filepath"
	"strings"
)

// Replace a payload on update without disturbing an unchanged file or the
// separate WebView2 profile. Write next to the target so rename stays local.
func install(file string, data []byte) error {
	if old, err := os.ReadFile(file); err == nil && bytes.Equal(old, data) {
		return nil
	}
	tmp, err := os.CreateTemp(filepath.Dir(file), ".install-*")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	_, writeErr := tmp.Write(data)
	closeErr := tmp.Close()
	if writeErr != nil {
		return writeErr
	}
	if closeErr != nil {
		return closeErr
	}
	return os.Rename(tmp.Name(), file)
}

// Path comes from a local Windows known folder. Encode spaces, Hangul, # and
// percent signs as URL path data while retaining the drive-letter colon.
func fileURL(file string) string {
	u := url.URL{Scheme: "file", Path: "/" + strings.ReplaceAll(file, `\`, "/")}
	return u.String()
}
